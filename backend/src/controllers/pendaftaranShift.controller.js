
import db from '../config/database.js';

const isValidId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

// Mengambil periode aktif dan status pendaftarannya.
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
// GET - DATA REKOMENDASI DAN PENDAFTARAN SHIFT
// GET /api/pendaftaran-shift/me
// =====================================================

export const getMyPendaftaranShift = async (req, res) => {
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
                message: 'Belum ada periode aktif.',
                data: {
                    activePeriod: null,
                    registrationOpen: false,
                    krs: null,
                    shifts: []
                }
            });
        }

        const activePeriod = periods[0];

        // Ambil KRS mahasiswa pada periode aktif.
        const [krsRows] = await db.execute(`
            SELECT
                id_krs,
                id_user,
                id_periode,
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
                message: 'Mahasiswa belum memiliki KRS.',
                data: {
                    activePeriod,
                    registrationOpen:
                        Number(activePeriod.registration_open) === 1,
                    krs: null,
                    shifts: []
                }
            });
        }

        const currentKrs = krsRows[0];

        // Ambil mata praktikum dan pendaftaran yang sudah ada.
        const [courseRows] = await db.execute(`
            SELECT
                kp.id_krs_praktikum,
                kp.id_mp,
                mp.kode_mp,
                mp.nama_mp,
                ps.id_pendaftaran,
                ps.id_shift
            FROM krs_praktikum kp
            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp
            LEFT JOIN pendaftaran_shift ps
                ON ps.id_krs_praktikum = kp.id_krs_praktikum
            WHERE kp.id_krs = ?
            ORDER BY mp.kode_mp ASC
        `, [currentKrs.id_krs]);

        const praktikum = courseRows.map((row) => ({
            id_krs_praktikum: Number(row.id_krs_praktikum),
            id_mp: Number(row.id_mp),
            kode_mp: row.kode_mp,
            nama_mp: row.nama_mp,
            pendaftaran: row.id_pendaftaran
                ? {
                    id_pendaftaran: Number(row.id_pendaftaran),
                    id_shift: Number(row.id_shift)
                }
                : null
        }));

        // Ambil jadwal kuliah reguler.
        const [jadwalKuliah] = await db.execute(`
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
        `, [currentKrs.id_krs]);

        // Ambil seluruh shift untuk mata praktikum pada KRS.
        let shifts = [];

        const selectedMpIds = praktikum.map((item) => item.id_mp);

        if (selectedMpIds.length > 0) {
            const placeholders = selectedMpIds.map(() => '?').join(', ');

            const [shiftRows] = await db.execute(`
                SELECT
                    v.id_shift,
                    v.id_periode,
                    v.id_mp,
                    v.id_ruang,
                    v.hari,
                    DATE_FORMAT(v.jam_mulai, '%H:%i') AS jam_mulai,
                    DATE_FORMAT(v.jam_selesai, '%H:%i') AS jam_selesai,
                    v.kuota,
                    v.terisi,
                    v.sisa_kuota,
                    v.status_shift,
                    mp.kode_mp,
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
            `, [activePeriod.id_periode, ...selectedMpIds]);

            shifts = shiftRows.map((row) => ({
                ...row,
                id_shift: Number(row.id_shift),
                id_mp: Number(row.id_mp),
                id_ruang: Number(row.id_ruang),
                kuota: Number(row.kuota),
                terisi: Number(row.terisi),
                sisa_kuota: Number(row.sisa_kuota)
            }));
        }

        return res.status(200).json({
            success: true,
            message: 'Data rekomendasi shift berhasil diambil.',
            data: {
                activePeriod,
                registrationOpen:
                    Number(activePeriod.registration_open) === 1,
                krs: {
                    ...currentKrs,
                    id_krs: Number(currentKrs.id_krs),
                    praktikum,
                    jadwal_kuliah: jadwalKuliah
                },
                shifts
            }
        });

    } catch (error) {
        console.error('Get Pendaftaran Shift Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil data rekomendasi shift.'
        });
    }
};


// =====================================================
// POST - DAFTAR SHIFT
// POST /api/pendaftaran-shift/me
// =====================================================

export const registerMyShift = async (req, res) => {
    const idUser = Number(req.user?.id_user);
    const idKrsPraktikum = Number(req.body?.id_krs_praktikum);
    const idShift = Number(req.body?.id_shift);

    let connection;

    try {
        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas mahasiswa tidak valid.'
            });
        }

        if (
            !isValidId(idKrsPraktikum) ||
            !isValidId(idShift)
        ) {
            return res.status(400).json({
                success: false,
                message: 'Data pendaftaran shift tidak valid.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Kunci periode agar perubahan pendaftaran tidak berlomba
        // dengan proses perubahan periode.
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
                message: 'Pendaftaran shift sedang ditutup.'
            });
        }

        // Pastikan KRS milik mahasiswa dan sudah terverifikasi.
        const [krsRows] = await connection.execute(`
            SELECT id_krs, status
            FROM krs_semester
            WHERE id_user = ?
              AND id_periode = ?
            LIMIT 1
            FOR UPDATE
        `, [idUser, activePeriod.id_periode]);

        if (krsRows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'KRS mahasiswa tidak ditemukan.'
            });
        }

        const currentKrs = krsRows[0];

        if (currentKrs.status !== 'terverifikasi') {
            await connection.rollback();

            return res.status(403).json({
                success: false,
                message: 'KRS harus terverifikasi sebelum memilih shift.'
            });
        }

        // Pastikan detail praktikum benar-benar milik KRS tersebut.
        const [courseRows] = await connection.execute(`
            SELECT
                kp.id_krs_praktikum,
                kp.id_mp,
                mp.nama_mp
            FROM krs_praktikum kp
            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp
            WHERE kp.id_krs_praktikum = ?
              AND kp.id_krs = ?
            LIMIT 1
            FOR UPDATE
        `, [idKrsPraktikum, currentKrs.id_krs]);

        if (courseRows.length === 0) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Mata praktikum tidak ditemukan dalam KRS Anda.'
            });
        }

        const course = courseRows[0];

        // Kunci shift untuk mencegah dua mahasiswa mengambil
        // kursi terakhir secara bersamaan.
        const [shiftRows] = await connection.execute(`
            SELECT
                id_shift,
                id_mp,
                hari,
                jam_mulai,
                jam_selesai,
                kuota
            FROM shift_praktikum
            WHERE id_shift = ?
              AND id_periode = ?
            LIMIT 1
            FOR UPDATE
        `, [idShift, activePeriod.id_periode]);

        if (shiftRows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Shift tidak ditemukan pada periode aktif.'
            });
        }

        const shift = shiftRows[0];

        if (Number(shift.id_mp) !== Number(course.id_mp)) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Shift tidak sesuai dengan mata praktikum yang dipilih.'
            });
        }

        // Pastikan mahasiswa belum terdaftar untuk mata praktikum ini.
        const [existingRegistration] = await connection.execute(`
            SELECT id_pendaftaran
            FROM pendaftaran_shift
            WHERE id_krs_praktikum = ?
            LIMIT 1
            FOR UPDATE
        `, [idKrsPraktikum]);

        if (existingRegistration.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Anda sudah memilih shift untuk mata praktikum ini.'
            });
        }

        // Validasi bentrok dengan jadwal kuliah reguler.
        const [classConflicts] = await connection.execute(`
            SELECT nama_mata_kuliah
            FROM jadwal_kuliah_krs
            WHERE id_krs = ?
              AND hari = ?
              AND jam_mulai < ?
              AND ? < jam_selesai
            LIMIT 1
        `, [
            currentKrs.id_krs,
            shift.hari,
            shift.jam_selesai,
            shift.jam_mulai
        ]);

        if (classConflicts.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: `Shift bentrok dengan kuliah ${classConflicts[0].nama_mata_kuliah}.`
            });
        }

        // Validasi bentrok dengan shift lain yang sudah dipilih.
        const [shiftConflicts] = await connection.execute(`
            SELECT
                mp.nama_mp,
                sp.jam_mulai,
                sp.jam_selesai
            FROM pendaftaran_shift ps
            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = ps.id_krs_praktikum
            JOIN shift_praktikum sp
                ON sp.id_shift = ps.id_shift
            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp
            WHERE kp.id_krs = ?
              AND kp.id_krs_praktikum <> ?
              AND sp.hari = ?
              AND sp.jam_mulai < ?
              AND ? < sp.jam_selesai
            LIMIT 1
        `, [
            currentKrs.id_krs,
            idKrsPraktikum,
            shift.hari,
            shift.jam_selesai,
            shift.jam_mulai
        ]);

        if (shiftConflicts.length > 0) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: `Shift bentrok dengan praktikum ${shiftConflicts[0].nama_mp}.`
            });
        }

        // Hitung ulang kuota di dalam transaksi.
        const [quotaRows] = await connection.execute(`
            SELECT COUNT(*) AS terisi
            FROM pendaftaran_shift
            WHERE id_shift = ?
        `, [idShift]);

        const terisi = Number(quotaRows[0].terisi);

        if (terisi >= Number(shift.kuota)) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Maaf, kuota shift sudah penuh.'
            });
        }

        // Simpan pendaftaran.
        const [insertResult] = await connection.execute(`
            INSERT INTO pendaftaran_shift (
                id_krs_praktikum,
                id_shift
            )
            VALUES (?, ?)
        `, [idKrsPraktikum, idShift]);

        const idPendaftaran = insertResult.insertId;

        // Catat aktivitas.
        await connection.execute(`
            INSERT INTO audit_logs (
                id_user,
                aksi,
                entitas,
                id_entitas,
                keterangan
            )
            VALUES (?, 'daftar_shift', 'pendaftaran_shift', ?, ?)
        `, [
            idUser,
            idPendaftaran,
            `Mahasiswa mendaftar ${course.nama_mp} pada Shift ${idShift}.`
        ]);

        // Notifikasi memakai id_pendaftaran sebagai satu-satunya sumber.
        await connection.execute(`
            INSERT INTO notifikasi (
                id_user,
                id_krs,
                id_pendaftaran,
                id_pengajuan,
                pesan
            )
            VALUES (?, NULL, ?, NULL, ?)
        `, [
            idUser,
            idPendaftaran,
            `Pendaftaran shift ${idShift} untuk ${course.nama_mp} berhasil disimpan.`
        ]);

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: `Pendaftaran ${course.nama_mp} pada Shift ${idShift} berhasil.`,
            data: {
                id_pendaftaran: idPendaftaran,
                id_krs_praktikum: idKrsPraktikum,
                id_shift: idShift
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => { });
        }

        console.error('Register Shift Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Anda sudah terdaftar pada shift untuk mata praktikum ini.'
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(409).json({
                success: false,
                message: 'Data KRS atau shift sudah tidak tersedia.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal mendaftarkan shift.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};
