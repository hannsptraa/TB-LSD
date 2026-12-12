
import db from '../config/database.js';

const isValidId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

// Status periode aktif.
const ACTIVE_PERIOD_QUERY = `
    SELECT
        id_periode,
        tahun_ajaran,
        semester,
        mode_override,
        tanggal_buka,
        tanggal_tutup,
        CASE
            WHEN mode_override = 'buka_manual' THEN 1
            WHEN mode_override = 'tutup_manual' THEN 0
            WHEN NOW() BETWEEN tanggal_buka AND tanggal_tutup THEN 1
            ELSE 0
        END AS registration_open,
        CASE
            WHEN mode_override = 'buka_manual' THEN 'Dibuka'
            WHEN mode_override = 'tutup_manual' THEN 'Ditutup'
            WHEN NOW() BETWEEN tanggal_buka AND tanggal_tutup THEN 'Dibuka'
            ELSE 'Ditutup'
        END AS status_pendaftaran
    FROM periode_pendaftaran
    WHERE is_aktif = 1
`;

// =====================================================
// HELPER: VALIDASI BENTROK JADWAL
// =====================================================

const checkScheduleConflict = async (
    connection,
    idKrs,
    idPendaftaran,
    targetShift
) => {
    // Bentrok dengan kuliah reguler.
    const [classConflicts] = await connection.execute(`
        SELECT nama_mata_kuliah
        FROM jadwal_kuliah_krs
        WHERE id_krs = ?
          AND hari = ?
          AND jam_mulai < ?
          AND ? < jam_selesai
        LIMIT 1
    `, [
        idKrs,
        targetShift.hari,
        targetShift.jam_selesai,
        targetShift.jam_mulai
    ]);

    if (classConflicts.length > 0) {
        return `Bentrok dengan kuliah ${classConflicts[0].nama_mata_kuliah}.`;
    }

    // Bentrok dengan shift praktikum lain yang sudah dipilih.
    const [shiftConflicts] = await connection.execute(`
        SELECT mp.nama_mp
        FROM pendaftaran_shift ps
        JOIN krs_praktikum kp
            ON kp.id_krs_praktikum = ps.id_krs_praktikum
        JOIN shift_praktikum sp
            ON sp.id_shift = ps.id_shift
        JOIN mata_praktikum mp
            ON mp.id_mp = kp.id_mp
        WHERE kp.id_krs = ?
          AND ps.id_pendaftaran <> ?
          AND sp.hari = ?
          AND sp.jam_mulai < ?
          AND ? < sp.jam_selesai
        LIMIT 1
    `, [
        idKrs,
        idPendaftaran,
        targetShift.hari,
        targetShift.jam_selesai,
        targetShift.jam_mulai
    ]);

    if (shiftConflicts.length > 0) {
        return `Bentrok dengan praktikum ${shiftConflicts[0].nama_mp}.`;
    }

    return null;
};


// =====================================================
// MAHASISWA: DATA PENGAJUAN TUKAR SHIFT
// GET /api/tukar-shift/me
// =====================================================

export const getMySwapData = async (req, res) => {
    try {
        const idUser = Number(req.user?.id_user);

        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas mahasiswa tidak valid.'
            });
        }

        const [periods] = await db.execute(ACTIVE_PERIOD_QUERY);

        if (periods.length > 1) {
            return res.status(409).json({
                success: false,
                message: 'Terdapat lebih dari satu periode aktif.'
            });
        }

        if (periods.length === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    activePeriod: null,
                    registrationOpen: false,
                    krs: null,
                    registeredList: [],
                    kuliah: [],
                    shifts: []
                }
            });
        }

        const activePeriod = periods[0];

        const [krsRows] = await db.execute(`
            SELECT
                id_krs,
                status,
                catatan_verifikasi
            FROM krs_semester
            WHERE id_user = ?
              AND id_periode = ?
            LIMIT 1
        `, [idUser, activePeriod.id_periode]);

        if (krsRows.length === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    activePeriod,
                    registrationOpen:
                        Number(activePeriod.registration_open) === 1,
                    krs: null,
                    registeredList: [],
                    kuliah: [],
                    shifts: []
                }
            });
        }

        const krs = krsRows[0];

        const [kuliah] = await db.execute(`
            SELECT
                id_jadwal,
                nama_mata_kuliah,
                hari,
                DATE_FORMAT(jam_mulai, '%H:%i') AS jam_mulai,
                DATE_FORMAT(jam_selesai, '%H:%i') AS jam_selesai
            FROM jadwal_kuliah_krs
            WHERE id_krs = ?
            ORDER BY
                FIELD(hari, 'Senin', 'Selasa', 'Rabu',
                      'Kamis', 'Jumat', 'Sabtu'),
                jam_mulai
        `, [krs.id_krs]);

        // Ambil seluruh shift yang sudah didaftarkan.
        const [registrationRows] = await db.execute(`
            SELECT
                ps.id_pendaftaran,
                ps.id_krs_praktikum,
                ps.id_shift AS registered_id_shift,
                kp.id_mp,
                mp.nama_mp,
                s.id_shift,
                s.id_periode,
                s.hari,
                DATE_FORMAT(s.jam_mulai, '%H:%i') AS jam_mulai,
                DATE_FORMAT(s.jam_selesai, '%H:%i') AS jam_selesai,
                s.kuota,
                v.terisi,
                v.sisa_kuota,
                v.status_shift,
                r.nama_ruang
            FROM pendaftaran_shift ps
            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = ps.id_krs_praktikum
            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp
            JOIN shift_praktikum s
                ON s.id_shift = ps.id_shift
            JOIN v_kuota_shift v
                ON v.id_shift = s.id_shift
            JOIN ruang_lab r
                ON r.id_ruang = s.id_ruang
            WHERE kp.id_krs = ?
            ORDER BY mp.kode_mp ASC
        `, [krs.id_krs]);

        const registrationIds = registrationRows.map(
            (item) => Number(item.id_pendaftaran)
        );

        let pendingRequests = [];

        if (registrationIds.length > 0) {
            const placeholders = registrationIds.map(() => '?').join(', ');

            const [pendingRows] = await db.execute(`
                SELECT
                    id_pengajuan,
                    id_pendaftaran,
                    status,
                    id_shift
                FROM pengajuan_tukar_shift
                WHERE status = 'menunggu'
                  AND id_pendaftaran IN (${placeholders})
            `, registrationIds);

            pendingRequests = pendingRows;
        }

        const registeredList = registrationRows.map((row) => {
            const pending = pendingRequests.find(
                (item) =>
                    Number(item.id_pendaftaran) ===
                    Number(row.id_pendaftaran)
            );

            return {
                reg: {
                    id_pendaftaran: Number(row.id_pendaftaran),
                    id_krs_praktikum: Number(row.id_krs_praktikum)
                },
                shift: {
                    id_shift: Number(row.id_shift),
                    id_mp: Number(row.id_mp),
                    nama_mp: row.nama_mp,
                    hari: row.hari,
                    jam_mulai: row.jam_mulai,
                    jam_selesai: row.jam_selesai,
                    kuota: Number(row.kuota),
                    terisi: Number(row.terisi),
                    sisa_kuota: Number(row.sisa_kuota),
                    status_shift: row.status_shift,
                    nama_ruang: row.nama_ruang
                },
                pendingRequest: pending
                    ? {
                        id_pengajuan: Number(pending.id_pengajuan),
                        id_shift_tujuan: Number(pending.id_shift)
                    }
                    : null
            };
        });

        // Ambil seluruh shift pada mata praktikum dalam KRS.
        const [courseRows] = await db.execute(`
            SELECT id_mp
            FROM krs_praktikum
            WHERE id_krs = ?
        `, [krs.id_krs]);

        const mpIds = courseRows.map((item) => Number(item.id_mp));

        let shifts = [];

        if (mpIds.length > 0) {
            const placeholders = mpIds.map(() => '?').join(', ');

            const [shiftRows] = await db.execute(`
                SELECT
                    v.id_shift,
                    v.id_mp,
                    v.id_ruang,
                    v.hari,
                    DATE_FORMAT(v.jam_mulai, '%H:%i') AS jam_mulai,
                    DATE_FORMAT(v.jam_selesai, '%H:%i') AS jam_selesai,
                    v.kuota,
                    v.terisi,
                    v.sisa_kuota,
                    v.status_shift,
                    mp.nama_mp,
                    r.nama_ruang
                FROM v_kuota_shift v
                JOIN mata_praktikum mp
                    ON mp.id_mp = v.id_mp
                JOIN ruang_lab r
                    ON r.id_ruang = v.id_ruang
                WHERE v.id_periode = ?
                  AND v.id_mp IN (${placeholders})
                ORDER BY
                    FIELD(v.hari, 'Senin', 'Selasa', 'Rabu',
                          'Kamis', 'Jumat', 'Sabtu'),
                    v.jam_mulai
            `, [activePeriod.id_periode, ...mpIds]);

            shifts = shiftRows.map((row) => ({
                ...row,
                id_shift: Number(row.id_shift),
                id_mp: Number(row.id_mp),
                kuota: Number(row.kuota),
                terisi: Number(row.terisi),
                sisa_kuota: Number(row.sisa_kuota)
            }));
        }

        return res.status(200).json({
            success: true,
            message: 'Data tukar shift berhasil diambil.',
            data: {
                activePeriod,
                registrationOpen:
                    Number(activePeriod.registration_open) === 1,
                krs: {
                    ...krs,
                    id_krs: Number(krs.id_krs)
                },
                registeredList,
                kuliah,
                shifts
            }
        });

    } catch (error) {
        console.error('Get My Swap Data Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil data tukar shift.'
        });
    }
};


// =====================================================
// MAHASISWA: MENGAJUKAN TUKAR SHIFT
// POST /api/tukar-shift/me
// =====================================================

export const createSwapRequest = async (req, res) => {
    const idUser = Number(req.user?.id_user);
    const idPendaftaran = Number(req.body?.id_pendaftaran);
    const idShiftTujuan = Number(req.body?.id_shift_tujuan);
    const alasan = String(req.body?.alasan || '').trim();

    let connection;

    try {
        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas mahasiswa tidak valid.'
            });
        }

        if (!isValidId(idPendaftaran) || !isValidId(idShiftTujuan)) {
            return res.status(400).json({
                success: false,
                message: 'Pendaftaran dan shift tujuan tidak valid.'
            });
        }

        if (!alasan) {
            return res.status(400).json({
                success: false,
                message: 'Alasan akademik pertukaran shift wajib diisi.'
            });
        }

        if (alasan.length > 255) {
            return res.status(400).json({
                success: false,
                message: 'Alasan maksimal 255 karakter.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [periods] = await connection.execute(
            `${ACTIVE_PERIOD_QUERY} FOR UPDATE`
        );

        if (periods.length !== 1) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Sistem harus memiliki tepat satu periode aktif.'
            });
        }

        const activePeriod = periods[0];

        if (Number(activePeriod.registration_open) !== 1) {
            await connection.rollback();

            return res.status(403).json({
                success: false,
                message: 'Pengajuan tukar shift hanya tersedia selama masa pendaftaran aktif.'
            });
        }

        // Pastikan pendaftaran milik mahasiswa dan KRS terverifikasi.
        const [registrationRows] = await connection.execute(`
            SELECT
                ps.id_pendaftaran,
                ps.id_shift AS id_shift_asal,
                kp.id_krs,
                kp.id_mp,
                k.id_periode
            FROM pendaftaran_shift ps
            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = ps.id_krs_praktikum
            JOIN krs_semester k
                ON k.id_krs = kp.id_krs
            WHERE ps.id_pendaftaran = ?
              AND k.id_user = ?
              AND k.id_periode = ?
              AND k.status = 'terverifikasi'
            LIMIT 1
            FOR UPDATE
        `, [
            idPendaftaran,
            idUser,
            activePeriod.id_periode
        ]);

        if (registrationRows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Pendaftaran shift tidak ditemukan atau KRS belum terverifikasi.'
            });
        }

        const registration = registrationRows[0];
        const idShiftAsal = Number(registration.id_shift_asal);

        if (idShiftAsal === idShiftTujuan) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Shift tujuan tidak boleh sama dengan shift asal.'
            });
        }

        // Kunci shift tujuan.
        const [targetRows] = await connection.execute(`
            SELECT
                id_shift,
                id_mp,
                id_periode,
                hari,
                jam_mulai,
                jam_selesai,
                kuota
            FROM shift_praktikum
            WHERE id_shift = ?
              AND id_periode = ?
              AND id_mp = ?
            LIMIT 1
            FOR UPDATE
        `, [
            idShiftTujuan,
            activePeriod.id_periode,
            registration.id_mp
        ]);

        if (targetRows.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Shift tujuan tidak sesuai dengan mata praktikum atau periode KRS.'
            });
        }

        const targetShift = targetRows[0];

        // Tidak boleh ada pengajuan lain yang masih menunggu.
        const [pendingRows] = await connection.execute(`
            SELECT id_pengajuan
            FROM pengajuan_tukar_shift
            WHERE id_pendaftaran = ?
              AND status = 'menunggu'
            LIMIT 1
            FOR UPDATE
        `, [idPendaftaran]);

        if (pendingRows.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Masih ada pengajuan tukar shift yang menunggu keputusan untuk praktikum ini.'
            });
        }

        // Validasi kapasitas terbaru.
        const [quotaRows] = await connection.execute(`
            SELECT COUNT(*) AS terisi
            FROM pendaftaran_shift
            WHERE id_shift = ?
        `, [idShiftTujuan]);

        if (Number(quotaRows[0].terisi) >= Number(targetShift.kuota)) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Kuota shift tujuan sudah penuh.'
            });
        }

        // Validasi bentrok jadwal.
        const conflict = await checkScheduleConflict(
            connection,
            registration.id_krs,
            idPendaftaran,
            targetShift
        );

        if (conflict) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: conflict
            });
        }

        // Simpan shift asal sebagai snapshot dan shift tujuan.
        const [insertResult] = await connection.execute(`
            INSERT INTO pengajuan_tukar_shift (
                id_pendaftaran,
                id_shift_asal,
                id_shift,
                alasan,
                status
            )
            VALUES (?, ?, ?, ?, 'menunggu')
        `, [
            idPendaftaran,
            idShiftAsal,
            idShiftTujuan,
            alasan
        ]);

        const idPengajuan = insertResult.insertId;

        // Catat aktivitas pengajuan.
        await connection.execute(`
            INSERT INTO audit_logs (
                id_user,
                aksi,
                entitas,
                id_entitas,
                keterangan
            )
            VALUES (
                ?,
                'AJUKAN_TUKAR_SHIFT',
                'pengajuan_tukar_shift',
                ?,
                ?
            )
        `, [
            idUser,
            idPengajuan,
            `Mengajukan pertukaran Shift ${idShiftAsal} ke Shift ${idShiftTujuan}.`
        ]);

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: 'Pengajuan tukar shift berhasil dikirim dan menunggu keputusan koordinator.',
            data: {
                id_pengajuan: idPengajuan,
                id_pendaftaran: idPendaftaran,
                id_shift_asal: idShiftAsal,
                id_shift_tujuan: idShiftTujuan,
                status: 'menunggu'
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => { });
        }

        console.error('Create Swap Request Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Pengajuan tukar shift tidak dapat dibuat karena data duplikat.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal mengirim pengajuan tukar shift.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// =====================================================
// KOORDINATOR: MELIHAT DAFTAR PENGAJUAN
// GET /api/tukar-shift/koordinator
// =====================================================

export const getSwapRequests = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                p.id_pengajuan,
                p.id_pendaftaran,
                p.id_shift_asal,
                p.id_shift AS id_shift_tujuan,
                p.alasan,
                p.status,
                p.catatan_keputusan,
                p.created_at,

                u.nama AS nama_mahasiswa,
                u.nomor_induk,

                mp.nama_mp,
                mp.kode_mp,

                asal.hari AS hari_asal,
                DATE_FORMAT(asal.jam_mulai, '%H:%i') AS mulai_asal,
                DATE_FORMAT(asal.jam_selesai, '%H:%i') AS selesai_asal,
                ra.nama_ruang AS ruang_asal,

                tujuan.hari AS hari_tujuan,
                DATE_FORMAT(tujuan.jam_mulai, '%H:%i') AS mulai_tujuan,
                DATE_FORMAT(tujuan.jam_selesai, '%H:%i') AS selesai_tujuan,
                rt.nama_ruang AS ruang_tujuan,
                vt.kuota AS kuota_tujuan,
                vt.terisi AS terisi_tujuan,
                vt.sisa_kuota AS sisa_tujuan

            FROM pengajuan_tukar_shift p

            JOIN pendaftaran_shift ps
                ON ps.id_pendaftaran = p.id_pendaftaran

            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = ps.id_krs_praktikum

            JOIN krs_semester k
                ON k.id_krs = kp.id_krs

            JOIN users u
                ON u.id_user = k.id_user

            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp

            JOIN shift_praktikum asal
                ON asal.id_shift = p.id_shift_asal

            JOIN shift_praktikum tujuan
                ON tujuan.id_shift = p.id_shift

            JOIN ruang_lab ra
                ON ra.id_ruang = asal.id_ruang

            JOIN ruang_lab rt
                ON rt.id_ruang = tujuan.id_ruang

            LEFT JOIN v_kuota_shift vt
                ON vt.id_shift = tujuan.id_shift

            ORDER BY
                FIELD(p.status, 'menunggu', 'disetujui', 'ditolak'),
                p.created_at DESC
        `);

        const data = rows.map((row) => ({
            id_pengajuan: Number(row.id_pengajuan),
            id_pendaftaran: Number(row.id_pendaftaran),
            id_shift_asal: Number(row.id_shift_asal),
            id_shift_tujuan: Number(row.id_shift_tujuan),
            alasan: row.alasan,
            status: row.status,
            catatan_keputusan: row.catatan_keputusan,
            created_at: row.created_at,

            mahasiswa: {
                nama: row.nama_mahasiswa,
                nomor_induk: row.nomor_induk
            },

            nama_mp: row.nama_mp,
            kode_mp: row.kode_mp,

            asal: {
                id_shift: Number(row.id_shift_asal),
                hari: row.hari_asal,
                jam_mulai: row.mulai_asal,
                jam_selesai: row.selesai_asal,
                nama_ruang: row.ruang_asal
            },

            tujuan: {
                id_shift: Number(row.id_shift_tujuan),
                hari: row.hari_tujuan,
                jam_mulai: row.mulai_tujuan,
                jam_selesai: row.selesai_tujuan,
                nama_ruang: row.ruang_tujuan,
                kuota: Number(row.kuota_tujuan),
                terisi: Number(row.terisi_tujuan),
                sisa_kuota: Number(row.sisa_tujuan)
            }
        }));

        return res.status(200).json({
            success: true,
            message: 'Daftar pengajuan tukar shift berhasil diambil.',
            data
        });

    } catch (error) {
        console.error('Get Swap Requests Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil daftar pengajuan tukar shift.'
        });
    }
};


// =====================================================
// KOORDINATOR: SETUJUI / TOLAK PENGAJUAN
// PATCH /api/tukar-shift/koordinator/:id
// =====================================================

export const decideSwapRequest = async (req, res) => {
    const idKoordinator = Number(req.user?.id_user);
    const idPengajuan = Number(req.params.id);
    const approve = req.body?.approve;
    const catatan = String(req.body?.catatan_keputusan || '').trim();

    let connection;

    try {
        if (!isValidId(idKoordinator) || !isValidId(idPengajuan)) {
            return res.status(400).json({
                success: false,
                message: 'Identitas koordinator atau pengajuan tidak valid.'
            });
        }

        if (typeof approve !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'Keputusan pengajuan tidak valid.'
            });
        }

        if (!approve && !catatan) {
            return res.status(400).json({
                success: false,
                message: 'Catatan keputusan wajib diisi saat menolak pengajuan.'
            });
        }

        if (catatan.length > 255) {
            return res.status(400).json({
                success: false,
                message: 'Catatan keputusan maksimal 255 karakter.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        const [requestRows] = await connection.execute(`
            SELECT
                p.id_pengajuan,
                p.id_pendaftaran,
                p.id_shift_asal,
                p.id_shift AS id_shift_tujuan,
                p.status,

                ps.id_shift AS id_shift_saat_ini,

                kp.id_krs,
                kp.id_mp,

                k.id_user,
                k.id_periode

            FROM pengajuan_tukar_shift p

            JOIN pendaftaran_shift ps
                ON ps.id_pendaftaran = p.id_pendaftaran

            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = ps.id_krs_praktikum

            JOIN krs_semester k
                ON k.id_krs = kp.id_krs

            WHERE p.id_pengajuan = ?
            LIMIT 1
            FOR UPDATE
        `, [idPengajuan]);

        if (requestRows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Pengajuan tukar shift tidak ditemukan.'
            });
        }

        const request = requestRows[0];

        if (request.status !== 'menunggu') {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Pengajuan tukar shift ini sudah diproses sebelumnya.'
            });
        }

        // Pastikan pendaftaran belum berubah sejak pengajuan dibuat.
        if (
            Number(request.id_shift_saat_ini) !==
            Number(request.id_shift_asal)
        ) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Shift asal sudah berubah. Pengajuan ini tidak dapat diproses.'
            });
        }

        if (approve) {
            // Kunci shift tujuan.
            const [targetRows] = await connection.execute(`
                SELECT
                    id_shift,
                    id_mp,
                    id_periode,
                    hari,
                    jam_mulai,
                    jam_selesai,
                    kuota
                FROM shift_praktikum
                WHERE id_shift = ?
                  AND id_periode = ?
                  AND id_mp = ?
                LIMIT 1
                FOR UPDATE
            `, [
                request.id_shift_tujuan,
                request.id_periode,
                request.id_mp
            ]);

            if (targetRows.length === 0) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: 'Shift tujuan sudah tidak tersedia atau tidak sesuai.'
                });
            }

            const targetShift = targetRows[0];

            // Periksa kuota terbaru.
            const [quotaRows] = await connection.execute(`
                SELECT COUNT(*) AS terisi
                FROM pendaftaran_shift
                WHERE id_shift = ?
            `, [request.id_shift_tujuan]);

            if (Number(quotaRows[0].terisi) >= Number(targetShift.kuota)) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: 'Kuota shift tujuan sudah penuh.'
                });
            }

            // Periksa kembali bentrok dengan jadwal mahasiswa.
            const conflict = await checkScheduleConflict(
                connection,
                request.id_krs,
                request.id_pendaftaran,
                targetShift
            );

            if (conflict) {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: `Pengajuan tidak dapat disetujui: ${conflict}`
                });
            }

            // Pindahkan pendaftaran hanya setelah seluruh validasi berhasil.
            await connection.execute(`
                UPDATE pendaftaran_shift
                SET id_shift = ?
                WHERE id_pendaftaran = ?
            `, [
                request.id_shift_tujuan,
                request.id_pendaftaran
            ]);

        }

        const finalStatus = approve ? 'disetujui' : 'ditolak';

        const finalNote = approve
            ? (catatan || 'Disetujui Koordinator Asisten.')
            : catatan;

        // Simpan keputusan koordinator.
        await connection.execute(`
            UPDATE pengajuan_tukar_shift
            SET
                status = ?,
                catatan_keputusan = ?
            WHERE id_pengajuan = ?
        `, [
            finalStatus,
            finalNote,
            idPengajuan
        ]);

        const aksi = approve
            ? 'SETUJUI_TUKAR_SHIFT'
            : 'TOLAK_TUKAR_SHIFT';

        const keterangan = approve
            ? `Menyetujui pertukaran Shift ${request.id_shift_asal} ke Shift ${request.id_shift_tujuan}.`
            : `Menolak pertukaran Shift ${request.id_shift_asal} ke Shift ${request.id_shift_tujuan}.`;

        await connection.execute(`
            INSERT INTO audit_logs (
                id_user,
                aksi,
                entitas,
                id_entitas,
                keterangan
            )
            VALUES (?, ?, 'pengajuan_tukar_shift', ?, ?)
        `, [
            idKoordinator,
            aksi,
            idPengajuan,
            keterangan
        ]);

        const pesan = approve
            ? `Pengajuan tukar shift Anda telah disetujui. Shift baru Anda adalah Shift ${request.id_shift_tujuan}.`
            : `Pengajuan tukar shift Anda ditolak: ${finalNote}`;

        // Notifikasi hanya memiliki satu sumber: id_pengajuan.
        await connection.execute(`
            INSERT INTO notifikasi (
                id_user,
                id_krs,
                id_pendaftaran,
                id_pengajuan,
                pesan
            )
            VALUES (?, NULL, NULL, ?, ?)
        `, [
            request.id_user,
            idPengajuan,
            pesan
        ]);

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: approve
                ? 'Pengajuan disetujui. Pendaftaran mahasiswa berhasil dipindahkan.'
                : 'Pengajuan tukar shift berhasil ditolak.',
            data: {
                id_pengajuan: idPengajuan,
                status: finalStatus,
                catatan_keputusan: finalNote
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => { });
        }

        console.error('Decide Swap Request Error:', error);

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(409).json({
                success: false,
                message: 'Data shift atau pendaftaran sudah tidak tersedia.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal memproses keputusan tukar shift.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};
