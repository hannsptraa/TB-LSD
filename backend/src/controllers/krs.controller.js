import db from '../config/database.js';

const ALLOWED_DAYS = [
    'Senin', 'Selasa', 'Rabu',
    'Kamis', 'Jumat', 'Sabtu'
];

const isValidId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

const normalizeTime = (value) => {
    if (typeof value !== 'string') return null;

    const match = value.trim().match(
        /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
    );

    if (!match) return null;

    return `${match[1]}:${match[2]}:${match[3] || '00'}`;
};

const isForeignKeyError = (error) =>
    error.code === 'ER_ROW_IS_REFERENCED_2' ||
    error.code === 'ER_ROW_IS_REFERENCED';

// ======================================================
// VALIDASI JADWAL KULIAH
// ======================================================

const validateScheduleRows = (rows) => {
    if (!Array.isArray(rows) || rows.length === 0) {
        return {
            error: 'Minimal satu jadwal kuliah reguler harus diisi.'
        };
    }

    const schedules = [];

    for (const row of rows) {
        const nama = String(row?.nama_mata_kuliah || '').trim();
        const hari = row?.hari;
        const mulai = normalizeTime(row?.jam_mulai);
        const selesai = normalizeTime(row?.jam_selesai);

        if (!nama || nama.length > 100) {
            return {
                error: 'Nama mata kuliah wajib diisi dan maksimal 100 karakter.'
            };
        }

        if (!ALLOWED_DAYS.includes(hari)) {
            return {
                error: `Hari untuk mata kuliah ${nama} tidak valid.`
            };
        }

        if (!mulai || !selesai || selesai <= mulai) {
            return {
                error: `Rentang jam mata kuliah ${nama} tidak valid.`
            };
        }

        schedules.push({
            nama_mata_kuliah: nama,
            hari,
            jam_mulai: mulai,
            jam_selesai: selesai
        });
    }

    // Memeriksa jadwal kuliah yang saling bentrok
    for (let i = 0; i < schedules.length; i++) {
        for (let j = i + 1; j < schedules.length; j++) {
            const a = schedules[i];
            const b = schedules[j];

            if (
                a.hari === b.hari &&
                a.jam_mulai < b.jam_selesai &&
                b.jam_mulai < a.jam_selesai
            ) {
                return {
                    error: `Jadwal ${a.nama_mata_kuliah} bentrok dengan ${b.nama_mata_kuliah} pada hari ${a.hari}.`
                };
            }
        }
    }

    return { value: schedules };
};

// ======================================================
// HELPER PERIODE AKTIF
// ======================================================

const ACTIVE_PERIOD_QUERY = `
    SELECT
        id_periode,
        tahun_ajaran,
        semester,
        DATE_FORMAT(tanggal_buka, '%Y-%m-%d %H:%i:%s') AS tanggal_buka,
        DATE_FORMAT(tanggal_tutup, '%Y-%m-%d %H:%i:%s') AS tanggal_tutup,
        mode_override,
        CASE
            WHEN mode_override = 'buka_manual' THEN 1
            WHEN mode_override = 'tutup_manual' THEN 0
            WHEN NOW() >= tanggal_buka AND NOW() < tanggal_tutup THEN 1
            ELSE 0
        END AS registration_open,
        CASE
            WHEN mode_override = 'buka_manual' THEN 'Dibuka (Manual)'
            WHEN mode_override = 'tutup_manual' THEN 'Ditutup (Manual)'
            WHEN NOW() < tanggal_buka THEN 'Belum Dibuka'
            WHEN NOW() >= tanggal_tutup THEN 'Ditutup'
            ELSE 'Dibuka'
        END AS status_pendaftaran
    FROM periode_pendaftaran
    WHERE is_aktif = 1
`;

// ======================================================
// GET - DATA KRS MAHASISWA LOGIN
// GET /api/krs/me
// ======================================================

export const getMyKrs = async (req, res) => {
    try {
        const idUser = Number(req.user?.id_user);

        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas mahasiswa tidak valid.'
            });
        }

        const [mataPraktikum] = await db.execute(`
            SELECT id_mp, kode_mp, nama_mp
            FROM mata_praktikum
            ORDER BY kode_mp ASC
        `);

        const [activePeriods] = await db.execute(
            ACTIVE_PERIOD_QUERY
        );

        if (activePeriods.length > 1) {
            return res.status(409).json({
                success: false,
                message: 'Terdapat lebih dari satu periode aktif. Hubungi koordinator.'
            });
        }

        if (activePeriods.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'Belum ada periode akademik aktif.',
                data: {
                    activePeriod: null,
                    registrationOpen: false,
                    mata_praktikum: mataPraktikum,
                    krs: null
                }
            });
        }

        const activePeriod = activePeriods[0];

        const [krsRows] = await db.execute(`
            SELECT
                id_krs,
                id_user,
                id_periode,
                status,
                catatan_verifikasi,
                created_at,
                updated_at
            FROM krs_semester
            WHERE id_user = ?
              AND id_periode = ?
            LIMIT 1
        `, [idUser, activePeriod.id_periode]);

        let krs = null;

        if (krsRows.length > 0) {
            const currentKrs = krsRows[0];

            const [praktikumRows] = await db.execute(`
                SELECT
                    kp.id_krs_praktikum,
                    kp.id_mp,
                    mp.kode_mp,
                    mp.nama_mp
                FROM krs_praktikum kp
                JOIN mata_praktikum mp
                    ON mp.id_mp = kp.id_mp
                WHERE kp.id_krs = ?
                ORDER BY mp.kode_mp ASC
            `, [currentKrs.id_krs]);

            const [jadwalRows] = await db.execute(`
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

            krs = {
                ...currentKrs,
                selected_mp_ids: praktikumRows.map(
                    (item) => Number(item.id_mp)
                ),
                mata_praktikum: praktikumRows,
                jadwal_kuliah: jadwalRows
            };
        }

        return res.status(200).json({
            success: true,
            message: 'Data KRS berhasil diambil.',
            data: {
                activePeriod,
                registrationOpen:
                    Number(activePeriod.registration_open) === 1,
                mata_praktikum: mataPraktikum,
                krs
            }
        });

    } catch (error) {
        console.error('Get My KRS Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil data KRS.'
        });
    }
};

// ======================================================
// PUT - SIMPAN / KIRIM ULANG KRS
// PUT /api/krs/me
// ======================================================

export const submitMyKrs = async (req, res) => {
    const idUser = Number(req.user?.id_user);
    let connection;

    try {
        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas mahasiswa tidak valid.'
            });
        }

        const selectedMp = req.body?.selected_mp;
        const scheduleValidation = validateScheduleRows(
            req.body?.jadwal_kuliah
        );

        if (!Array.isArray(selectedMp) || selectedMp.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'Pilih minimal satu mata praktikum.'
            });
        }

        const selectedIds = selectedMp.map(Number);

        if (
            selectedIds.some((id) => !isValidId(id)) ||
            new Set(selectedIds).size !== selectedIds.length
        ) {
            return res.status(400).json({
                success: false,
                message: 'Daftar mata praktikum tidak valid atau mengandung duplikasi.'
            });
        }

        if (scheduleValidation.error) {
            return res.status(400).json({
                success: false,
                message: scheduleValidation.error
            });
        }

        const schedules = scheduleValidation.value;

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Pastikan hanya satu periode aktif
        const [activePeriods] = await connection.execute(`
            ${ACTIVE_PERIOD_QUERY}
            FOR UPDATE
        `);

        if (activePeriods.length !== 1) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: activePeriods.length === 0
                    ? 'Belum ada periode pendaftaran yang aktif.'
                    : 'Sistem memiliki lebih dari satu periode aktif.'
            });
        }

        const activePeriod = activePeriods[0];

        if (Number(activePeriod.registration_open) !== 1) {
            await connection.rollback();

            return res.status(403).json({
                success: false,
                message: `Pendaftaran KRS sedang ${activePeriod.status_pendaftaran.toLowerCase()}.`
            });
        }

        // Pastikan semua mata praktikum tersedia
        const placeholders = selectedIds.map(() => '?').join(', ');

        const [availableMp] = await connection.execute(`
            SELECT id_mp
            FROM mata_praktikum
            WHERE id_mp IN (${placeholders})
        `, selectedIds);

        if (availableMp.length !== selectedIds.length) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: 'Ada mata praktikum yang tidak ditemukan.'
            });
        }

        // Cari KRS mahasiswa pada periode aktif
        const [existingRows] = await connection.execute(`
            SELECT id_krs, status
            FROM krs_semester
            WHERE id_user = ?
              AND id_periode = ?
            FOR UPDATE
        `, [idUser, activePeriod.id_periode]);

        let idKrs;
        let aksiAudit;

        if (existingRows.length > 0) {
            const existing = existingRows[0];

            if (existing.status === 'terverifikasi') {
                await connection.rollback();

                return res.status(409).json({
                    success: false,
                    message: 'KRS sudah terverifikasi dan tidak dapat diubah.'
                });
            }

            idKrs = existing.id_krs;
            aksiAudit = existing.status === 'ditolak'
                ? 'kirim_ulang_krs'
                : 'perbarui_krs';

            await connection.execute(`
                UPDATE krs_semester
                SET
                    status = 'menunggu_verifikasi',
                    catatan_verifikasi = NULL
                WHERE id_krs = ?
            `, [idKrs]);

            // Hapus detail sebelumnya sebelum memasukkan detail baru
            await connection.execute(`
                DELETE FROM jadwal_kuliah_krs
                WHERE id_krs = ?
            `, [idKrs]);

            await connection.execute(`
                DELETE FROM krs_praktikum
                WHERE id_krs = ?
            `, [idKrs]);

        } else {
            const [insertResult] = await connection.execute(`
                INSERT INTO krs_semester (
                    id_user,
                    id_periode,
                    status
                )
                VALUES (?, ?, 'menunggu_verifikasi')
            `, [idUser, activePeriod.id_periode]);

            idKrs = insertResult.insertId;
            aksiAudit = 'kirim_krs';
        }

        // Simpan mata praktikum
        for (const idMp of selectedIds) {
            await connection.execute(`
                INSERT INTO krs_praktikum (id_krs, id_mp)
                VALUES (?, ?)
            `, [idKrs, idMp]);
        }

        // Simpan jadwal kuliah reguler
        for (const schedule of schedules) {
            await connection.execute(`
                INSERT INTO jadwal_kuliah_krs (
                    id_krs,
                    nama_mata_kuliah,
                    hari,
                    jam_mulai,
                    jam_selesai
                )
                VALUES (?, ?, ?, ?, ?)
            `, [
                idKrs,
                schedule.nama_mata_kuliah,
                schedule.hari,
                schedule.jam_mulai,
                schedule.jam_selesai
            ]);
        }

        // Catat aktivitas pengiriman KRS
        await connection.execute(`
            INSERT INTO audit_logs (
                id_user,
                aksi,
                entitas,
                id_entitas,
                keterangan
            )
            VALUES (?, ?, 'krs_semester', ?, ?)
        `, [
            idUser,
            aksiAudit,
            idKrs,
            `KRS dikirim untuk periode ${activePeriod.tahun_ajaran} ${activePeriod.semester}.`
        ]);

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: 'KRS berhasil dikirim dan menunggu verifikasi koordinator.',
            data: {
                id_krs: idKrs,
                id_periode: activePeriod.id_periode,
                status: 'menunggu_verifikasi'
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => { });
        }

        console.error('Submit KRS Error:', error);

        if (isForeignKeyError(error)) {
            return res.status(409).json({
                success: false,
                message: 'Detail KRS tidak dapat diubah karena sudah digunakan pada pendaftaran shift.'
            });
        }

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Data KRS mengandung jadwal atau mata praktikum duplikat.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menyimpan KRS.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};

// ======================================================
// GET - DAFTAR KRS UNTUK VERIFIKASI KOORDINATOR
// GET /api/krs/verifikasi
// ======================================================

export const getKrsForVerification = async (req, res) => {
    try {
        // Ambil tepat satu periode akademik aktif
        const [periods] = await db.execute(`
            SELECT
                id_periode,
                tahun_ajaran,
                semester
            FROM periode_pendaftaran
            WHERE is_aktif = 1
        `);

        if (periods.length !== 1) {
            return res.status(200).json({
                success: true,
                message: periods.length === 0
                    ? 'Belum ada periode akademik aktif.'
                    : 'Terdapat lebih dari satu periode aktif.',
                data: {
                    activePeriod: null,
                    krs: []
                }
            });
        }

        const activePeriod = periods[0];

        // Ambil seluruh pengajuan KRS pada periode aktif
        const [krsRows] = await db.execute(`
            SELECT
                k.id_krs,
                k.id_user,
                k.id_periode,
                k.status,
                k.catatan_verifikasi,
                DATE_FORMAT(
                    k.created_at,
                    '%Y-%m-%d %H:%i:%s'
                ) AS created_at,
                u.nama,
                u.nomor_induk
            FROM krs_semester k
            JOIN users u
                ON u.id_user = k.id_user
            WHERE k.id_periode = ?
            ORDER BY
                FIELD(
                    k.status,
                    'menunggu_verifikasi',
                    'ditolak',
                    'terverifikasi'
                ),
                k.created_at ASC
        `, [activePeriod.id_periode]);

        if (krsRows.length === 0) {
            return res.status(200).json({
                success: true,
                message: 'Belum ada pengajuan KRS pada periode aktif.',
                data: {
                    activePeriod,
                    krs: []
                }
            });
        }

        const ids = krsRows.map((item) => item.id_krs);
        const placeholders = ids.map(() => '?').join(', ');

        // Ambil seluruh mata praktikum untuk KRS yang ditampilkan
        const [mpRows] = await db.execute(`
            SELECT
                kp.id_krs,
                kp.id_krs_praktikum,
                mp.id_mp,
                mp.kode_mp,
                mp.nama_mp
            FROM krs_praktikum kp
            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp
            WHERE kp.id_krs IN (${placeholders})
            ORDER BY mp.kode_mp ASC
        `, ids);

        // Ambil seluruh jadwal kuliah reguler
        const [jadwalRows] = await db.execute(`
            SELECT
                id_krs,
                id_jadwal,
                nama_mata_kuliah,
                hari,
                DATE_FORMAT(jam_mulai, '%H:%i') AS jam_mulai,
                DATE_FORMAT(jam_selesai, '%H:%i') AS jam_selesai
            FROM jadwal_kuliah_krs
            WHERE id_krs IN (${placeholders})
            ORDER BY
                FIELD(hari, 'Senin', 'Selasa', 'Rabu',
                      'Kamis', 'Jumat', 'Sabtu'),
                jam_mulai
        `, ids);

        // Gabungkan detail dengan data KRS
        const krs = krsRows.map((item) => {
            const mataPraktikum = mpRows
                .filter((mp) => Number(mp.id_krs) === Number(item.id_krs))
                .map(({ id_krs, ...mp }) => mp);

            const jadwalKuliah = jadwalRows
                .filter((jadwal) => Number(jadwal.id_krs) === Number(item.id_krs))
                .map(({ id_krs, ...jadwal }) => jadwal);

            return {
                ...item,
                jumlah_praktikum: mataPraktikum.length,
                mata_praktikum: mataPraktikum,
                jadwal_kuliah: jadwalKuliah
            };
        });

        return res.status(200).json({
            success: true,
            message: 'Daftar pengajuan KRS berhasil diambil.',
            data: {
                activePeriod,
                krs
            }
        });

    } catch (error) {
        console.error('Get KRS Verification Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil daftar pengajuan KRS.'
        });
    }
};


// ======================================================
// PATCH - SETUJUI / TOLAK KRS
// PATCH /api/krs/verifikasi/:id
// ======================================================

export const processKrsVerification = async (req, res) => {
    const idKrs = Number(req.params.id);
    const idKoordinator = Number(req.user?.id_user);

    const approve = req.body?.approve;
    const catatan = String(
        req.body?.catatan_verifikasi || ''
    ).trim();

    let connection;

    try {
        if (!isValidId(idKrs)) {
            return res.status(400).json({
                success: false,
                message: 'ID KRS tidak valid.'
            });
        }

        if (!isValidId(idKoordinator)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas koordinator tidak valid.'
            });
        }

        if (typeof approve !== 'boolean') {
            return res.status(400).json({
                success: false,
                message: 'Keputusan verifikasi tidak valid.'
            });
        }

        if (!approve && !catatan) {
            return res.status(400).json({
                success: false,
                message: 'Catatan wajib diisi untuk menolak KRS.'
            });
        }

        if (catatan.length > 255) {
            return res.status(400).json({
                success: false,
                message: 'Catatan maksimal 255 karakter.'
            });
        }

        connection = await db.getConnection();
        await connection.beginTransaction();

        // Kunci KRS supaya tidak diproses dua kali bersamaan
        const [rows] = await connection.execute(`
            SELECT
                id_krs,
                id_user,
                id_periode,
                status
            FROM krs_semester
            WHERE id_krs = ?
            FOR UPDATE
        `, [idKrs]);

        if (rows.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Pengajuan KRS tidak ditemukan.'
            });
        }

        const currentKrs = rows[0];

        if (currentKrs.status !== 'menunggu_verifikasi') {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'KRS ini sudah diproses atau tidak lagi menunggu verifikasi.'
            });
        }

        // Pastikan KRS masih berasal dari periode aktif
        const [activePeriods] = await connection.execute(`
            SELECT id_periode
            FROM periode_pendaftaran
            WHERE is_aktif = 1
        `);

        if (
            activePeriods.length !== 1 ||
            Number(activePeriods[0].id_periode) !== Number(currentKrs.id_periode)
        ) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'KRS tidak berasal dari periode akademik yang sedang aktif.'
            });
        }

        const nextStatus = approve ? 'terverifikasi' : 'ditolak';

        const nextNote = approve
            ? (catatan || null)
            : catatan;

        // Perbarui status KRS
        await connection.execute(`
            UPDATE krs_semester
            SET
                status = ?,
                catatan_verifikasi = ?
            WHERE id_krs = ?
        `, [nextStatus, nextNote, idKrs]);

        // Catat aktivitas koordinator
        await connection.execute(`
            INSERT INTO audit_logs (
                id_user,
                aksi,
                entitas,
                id_entitas,
                keterangan
            )
            VALUES (?, ?, 'krs_semester', ?, ?)
        `, [
            idKoordinator,
            approve ? 'verifikasi_krs' : 'tolak_krs',
            idKrs,
            approve
                ? 'Status menjadi terverifikasi.'
                : 'KRS ditolak. Catatan perbaikan tersimpan pada data KRS'
        ]);

        // Buat notifikasi untuk mahasiswa
        await connection.execute(`
            INSERT INTO notifikasi (
                id_user,
                id_krs,
                id_pendaftaran,
                id_pengajuan,
                pesan
            )
            VALUES (?, ?, NULL, NULL, ?)
        `, [
            currentKrs.id_user,
            idKrs,
            approve
                ? 'KRS semester Anda telah terverifikasi.'
                : 'KRS Anda ditolak. Silakan periksa catatan verifikasi.'
        ]);

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: approve
                ? 'KRS berhasil disetujui dan diverifikasi.'
                : 'KRS berhasil ditolak dengan catatan perbaikan.',
            data: {
                id_krs: idKrs,
                status: nextStatus,
                catatan_verifikasi: nextNote
            }
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => { });
        }

        console.error('Process KRS Verification Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal memproses verifikasi KRS.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};