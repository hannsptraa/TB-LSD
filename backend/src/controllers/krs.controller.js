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