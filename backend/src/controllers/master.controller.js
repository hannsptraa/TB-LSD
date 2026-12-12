
import db from '../config/database.js';

const ALLOWED_DAYS = [
    'Senin',
    'Selasa',
    'Rabu',
    'Kamis',
    'Jumat',
    'Sabtu'
];

// Helper validasi ID
const isValidId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

// Helper mendeteksi error foreign key saat DELETE
const isForeignKeyDeleteError = (error) =>
    error.code === 'ER_ROW_IS_REFERENCED_2' ||
    error.code === 'ER_ROW_IS_REFERENCED';

// Helper membuat format waktu HH:mm:ss
const normalizeTime = (value) => {
    if (typeof value !== 'string') return null;

    const match = value.trim().match(
        /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
    );

    if (!match) return null;

    return `${match[1]}:${match[2]}:${match[3] || '00'}`;
};


// ======================================================
// GET MASTER DATA
// Mengambil mata praktikum, ruang, periode aktif, dan shift
// ======================================================

export const getMasterData = async (req, res) => {
    try {
        const [mataPraktikum] = await db.execute(`
            SELECT id_mp, kode_mp, nama_mp
            FROM mata_praktikum
            ORDER BY kode_mp ASC
        `);

        const [ruangLab] = await db.execute(`
            SELECT id_ruang, nama_ruang, kapasitas_kursi
            FROM ruang_lab
            ORDER BY nama_ruang ASC
        `);

        const [activePeriods] = await db.execute(`
            SELECT
                id_periode,
                tahun_ajaran,
                semester
            FROM periode_pendaftaran
            WHERE is_aktif = 1
            ORDER BY id_periode DESC
        `);

        let activePeriod = null;
        let activePeriodWarning = null;
        let shifts = [];

        if (activePeriods.length === 0) {
            activePeriodWarning =
                'Belum ada periode pendaftaran yang aktif. Shift baru belum dapat dibuat.';

        } else if (activePeriods.length > 1) {
            activePeriodWarning =
                'Terdapat lebih dari satu periode aktif. Perbaiki pengaturan periode terlebih dahulu.';

        } else {
            activePeriod = activePeriods[0];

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
                    r.nama_ruang,
                    r.kapasitas_kursi
                FROM v_kuota_shift v
                JOIN mata_praktikum mp
                    ON mp.id_mp = v.id_mp
                JOIN ruang_lab r
                    ON r.id_ruang = v.id_ruang
                WHERE v.id_periode = ?
                ORDER BY
                    FIELD(v.hari, 'Senin', 'Selasa', 'Rabu',
                          'Kamis', 'Jumat', 'Sabtu'),
                    v.jam_mulai
            `, [activePeriod.id_periode]);

            shifts = shiftRows;
        }

        return res.status(200).json({
            success: true,
            message: 'Data master berhasil diambil.',
            data: {
                mata_praktikum: mataPraktikum,
                ruang_lab: ruangLab,
                shifts,
                activePeriod,
                activePeriodWarning
            }
        });

    } catch (error) {
        console.error('Get Master Data Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil data master.'
        });
    }
};


// ======================================================
// MATA PRAKTIKUM
// ======================================================

// POST - Tambah mata praktikum
export const createMataPraktikum = async (req, res) => {
    try {
        const kode = String(req.body?.kode_mp || '').trim().toUpperCase();
        const nama = String(req.body?.nama_mp || '').trim();

        if (!kode || !nama) {
            return res.status(400).json({
                success: false,
                message: 'Kode dan nama mata praktikum wajib diisi.'
            });
        }

        if (kode.length > 10 || nama.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Kode maksimal 10 dan nama maksimal 100 karakter.'
            });
        }

        const [result] = await db.execute(`
            INSERT INTO mata_praktikum (kode_mp, nama_mp)
            VALUES (?, ?)
        `, [kode, nama]);

        const [rows] = await db.execute(`
            SELECT id_mp, kode_mp, nama_mp
            FROM mata_praktikum
            WHERE id_mp = ?
        `, [result.insertId]);

        return res.status(201).json({
            success: true,
            message: 'Mata praktikum berhasil ditambahkan.',
            data: rows[0]
        });

    } catch (error) {
        console.error('Create Mata Praktikum Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Kode mata praktikum sudah digunakan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menambahkan mata praktikum.'
        });
    }
};


// PUT - Edit mata praktikum
export const updateMataPraktikum = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const kode = String(req.body?.kode_mp || '').trim().toUpperCase();
        const nama = String(req.body?.nama_mp || '').trim();

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID mata praktikum tidak valid.'
            });
        }

        if (!kode || !nama || kode.length > 10 || nama.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Kode dan nama wajib diisi. Maksimal 10 dan 100 karakter.'
            });
        }

        const [existing] = await db.execute(
            'SELECT id_mp FROM mata_praktikum WHERE id_mp = ?',
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Mata praktikum tidak ditemukan.'
            });
        }

        await db.execute(`
            UPDATE mata_praktikum
            SET kode_mp = ?, nama_mp = ?
            WHERE id_mp = ?
        `, [kode, nama, id]);

        const [rows] = await db.execute(`
            SELECT id_mp, kode_mp, nama_mp
            FROM mata_praktikum
            WHERE id_mp = ?
        `, [id]);

        return res.status(200).json({
            success: true,
            message: 'Mata praktikum berhasil diperbarui.',
            data: rows[0]
        });

    } catch (error) {
        console.error('Update Mata Praktikum Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Kode mata praktikum sudah digunakan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui mata praktikum.'
        });
    }
};


// DELETE - Hapus mata praktikum
export const deleteMataPraktikum = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID mata praktikum tidak valid.'
            });
        }

        const [result] = await db.execute(
            'DELETE FROM mata_praktikum WHERE id_mp = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Mata praktikum tidak ditemukan.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Mata praktikum berhasil dihapus.'
        });

    } catch (error) {
        console.error('Delete Mata Praktikum Error:', error);

        if (isForeignKeyDeleteError(error)) {
            return res.status(409).json({
                success: false,
                message: 'Mata praktikum tidak dapat dihapus karena masih digunakan pada KRS atau jadwal shift.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menghapus mata praktikum.'
        });
    }
};


// ======================================================
// RUANG LABORATORIUM
// ======================================================

// POST - Tambah ruang
export const createRuangLab = async (req, res) => {
    try {
        const nama = String(req.body?.nama_ruang || '').trim();
        const kapasitas = Number(req.body?.kapasitas_kursi);

        if (!nama || nama.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'Nama ruang wajib diisi dan maksimal 50 karakter.'
            });
        }

        if (
            !Number.isSafeInteger(kapasitas) ||
            kapasitas < 1 ||
            kapasitas > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Kapasitas harus berupa angka 1 sampai 100.'
            });
        }

        const [result] = await db.execute(`
            INSERT INTO ruang_lab (nama_ruang, kapasitas_kursi)
            VALUES (?, ?)
        `, [nama, kapasitas]);

        const [rows] = await db.execute(`
            SELECT id_ruang, nama_ruang, kapasitas_kursi
            FROM ruang_lab
            WHERE id_ruang = ?
        `, [result.insertId]);

        return res.status(201).json({
            success: true,
            message: 'Ruang laboratorium berhasil ditambahkan.',
            data: rows[0]
        });

    } catch (error) {
        console.error('Create Ruang Lab Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Nama ruang laboratorium sudah digunakan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menambahkan ruang laboratorium.'
        });
    }
};


// PUT - Edit ruang
export const updateRuangLab = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const nama = String(req.body?.nama_ruang || '').trim();
        const kapasitas = Number(req.body?.kapasitas_kursi);

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID ruang tidak valid.'
            });
        }

        if (!nama || nama.length > 50) {
            return res.status(400).json({
                success: false,
                message: 'Nama ruang wajib diisi dan maksimal 50 karakter.'
            });
        }

        if (
            !Number.isSafeInteger(kapasitas) ||
            kapasitas < 1 ||
            kapasitas > 100
        ) {
            return res.status(400).json({
                success: false,
                message: 'Kapasitas harus berupa angka 1 sampai 100.'
            });
        }

        const [existing] = await db.execute(
            'SELECT id_ruang FROM ruang_lab WHERE id_ruang = ?',
            [id]
        );

        if (existing.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Ruang laboratorium tidak ditemukan.'
            });
        }

        await db.execute(`
            UPDATE ruang_lab
            SET nama_ruang = ?, kapasitas_kursi = ?
            WHERE id_ruang = ?
        `, [nama, kapasitas, id]);

        const [rows] = await db.execute(`
            SELECT id_ruang, nama_ruang, kapasitas_kursi
            FROM ruang_lab
            WHERE id_ruang = ?
        `, [id]);

        return res.status(200).json({
            success: true,
            message: 'Ruang laboratorium berhasil diperbarui.',
            data: rows[0]
        });

    } catch (error) {
        console.error('Update Ruang Lab Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Nama ruang laboratorium sudah digunakan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui ruang laboratorium.'
        });
    }
};


// DELETE - Hapus ruang
export const deleteRuangLab = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID ruang tidak valid.'
            });
        }

        const [result] = await db.execute(
            'DELETE FROM ruang_lab WHERE id_ruang = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Ruang laboratorium tidak ditemukan.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Ruang laboratorium berhasil dihapus.'
        });

    } catch (error) {
        console.error('Delete Ruang Lab Error:', error);

        if (isForeignKeyDeleteError(error)) {
            return res.status(409).json({
                success: false,
                message: 'Ruang tidak dapat dihapus karena masih digunakan oleh jadwal shift.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menghapus ruang laboratorium.'
        });
    }
};


// ======================================================
// HELPER SHIFT
// ======================================================

const validateShiftPayload = (body) => {
    const idMp = Number(body?.id_mp);
    const idRuang = Number(body?.id_ruang);
    const hari = body?.hari;
    const jamMulai = normalizeTime(body?.jam_mulai);
    const jamSelesai = normalizeTime(body?.jam_selesai);
    const kuota = Number(body?.kuota);

    if (!isValidId(idMp) || !isValidId(idRuang)) {
        return {
            error: 'Mata praktikum dan ruang laboratorium wajib dipilih.'
        };
    }

    if (!ALLOWED_DAYS.includes(hari)) {
        return {
            error: 'Hari praktikum tidak valid.'
        };
    }

    if (!jamMulai || !jamSelesai || jamSelesai <= jamMulai) {
        return {
            error: 'Jam selesai harus lebih besar daripada jam mulai.'
        };
    }

    if (
        !Number.isSafeInteger(kuota) ||
        kuota < 1 ||
        kuota > 60
    ) {
        return {
            error: 'Kuota shift harus berupa angka 1 sampai 60.'
        };
    }

    return {
        value: {
            id_mp: idMp,
            id_ruang: idRuang,
            hari,
            jam_mulai: jamMulai,
            jam_selesai: jamSelesai,
            kuota
        }
    };
};


// Mendapatkan tepat satu periode aktif
const getSingleActivePeriod = async (connection) => {
    const [periods] = await connection.execute(`
        SELECT id_periode, tahun_ajaran, semester
        FROM periode_pendaftaran
        WHERE is_aktif = 1
        FOR UPDATE
    `);

    return periods;
};


// Memastikan mata praktikum dan ruang tersedia
const validateShiftReferences = async (
    connection,
    idMp,
    idRuang
) => {
    const [mp] = await connection.execute(
        'SELECT id_mp FROM mata_praktikum WHERE id_mp = ?',
        [idMp]
    );

    if (mp.length === 0) {
        return 'Mata praktikum tidak ditemukan.';
    }

    const [ruang] = await connection.execute(
        'SELECT id_ruang FROM ruang_lab WHERE id_ruang = ?',
        [idRuang]
    );

    if (ruang.length === 0) {
        return 'Ruang laboratorium tidak ditemukan.';
    }

    return null;
};


// ======================================================
// SHIFT PRAKTIKUM
// ======================================================


// POST - Tambah shift
export const createShift = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const validation = validateShiftPayload(req.body);

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const data = validation.value;

        await connection.beginTransaction();

        const activePeriods = await getSingleActivePeriod(connection);

        if (activePeriods.length !== 1) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: activePeriods.length === 0
                    ? 'Tidak ada periode aktif. Aktifkan satu periode terlebih dahulu.'
                    : 'Terdapat lebih dari satu periode aktif. Perbaiki pengaturan periode terlebih dahulu.'
            });
        }

        const activePeriod = activePeriods[0];

        const referenceError = await validateShiftReferences(
            connection,
            data.id_mp,
            data.id_ruang
        );

        if (referenceError) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: referenceError
            });
        }

        const [result] = await connection.execute(`
            INSERT INTO shift_praktikum (
                id_periode,
                id_mp,
                id_ruang,
                hari,
                jam_mulai,
                jam_selesai,
                kuota
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `, [
            activePeriod.id_periode,
            data.id_mp,
            data.id_ruang,
            data.hari,
            data.jam_mulai,
            data.jam_selesai,
            data.kuota
        ]);

        await connection.commit();

        return res.status(201).json({
            success: true,
            message: 'Shift praktikum berhasil ditambahkan.',
            data: {
                id_shift: result.insertId,
                id_periode: activePeriod.id_periode,
                ...data
            }
        });

    } catch (error) {
        await connection.rollback().catch(() => { });

        console.error('Create Shift Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ruang sudah memiliki shift dengan hari dan jam mulai tersebut pada periode aktif.'
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                success: false,
                message: 'Periode, mata praktikum, atau ruang tidak ditemukan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menambahkan shift.'
        });

    } finally {
        connection.release();
    }
};


// PUT - Edit shift
export const updateShift = async (req, res) => {
    const connection = await db.getConnection();

    try {
        const id = Number(req.params.id);
        const validation = validateShiftPayload(req.body);

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID shift tidak valid.'
            });
        }

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const data = validation.value;

        await connection.beginTransaction();

        const activePeriods = await getSingleActivePeriod(connection);

        if (activePeriods.length !== 1) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: 'Sistem harus memiliki tepat satu periode aktif untuk mengubah shift.'
            });
        }

        const activePeriod = activePeriods[0];

        const [existing] = await connection.execute(`
            SELECT id_shift
            FROM shift_praktikum
            WHERE id_shift = ? AND id_periode = ?
            FOR UPDATE
        `, [id, activePeriod.id_periode]);

        if (existing.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Shift tidak ditemukan pada periode aktif.'
            });
        }

        // Kuota tidak boleh lebih kecil dari jumlah peserta
        const [quotaRows] = await connection.execute(`
            SELECT terisi
            FROM v_kuota_shift
            WHERE id_shift = ?
        `, [id]);

        const terisi = Number(quotaRows[0]?.terisi || 0);

        if (data.kuota < terisi) {
            await connection.rollback();

            return res.status(409).json({
                success: false,
                message: `Kuota tidak boleh lebih kecil dari jumlah praktikan terdaftar (${terisi}).`
            });
        }

        const referenceError = await validateShiftReferences(
            connection,
            data.id_mp,
            data.id_ruang
        );

        if (referenceError) {
            await connection.rollback();

            return res.status(400).json({
                success: false,
                message: referenceError
            });
        }

        await connection.execute(`
            UPDATE shift_praktikum
            SET
                id_mp = ?,
                id_ruang = ?,
                hari = ?,
                jam_mulai = ?,
                jam_selesai = ?,
                kuota = ?
            WHERE id_shift = ? AND id_periode = ?
        `, [
            data.id_mp,
            data.id_ruang,
            data.hari,
            data.jam_mulai,
            data.jam_selesai,
            data.kuota,
            id,
            activePeriod.id_periode
        ]);

        await connection.commit();

        return res.status(200).json({
            success: true,
            message: 'Shift praktikum berhasil diperbarui.',
            data: {
                id_shift: id,
                id_periode: activePeriod.id_periode,
                ...data
            }
        });

    } catch (error) {
        await connection.rollback().catch(() => { });

        console.error('Update Shift Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Ruang sudah memiliki shift dengan hari dan jam mulai tersebut pada periode aktif.'
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({
                success: false,
                message: 'Mata praktikum atau ruang tidak ditemukan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui shift.'
        });

    } finally {
        connection.release();
    }
};


// DELETE - Hapus shift
export const deleteShift = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID shift tidak valid.'
            });
        }

        const [activePeriods] = await db.execute(`
            SELECT id_periode
            FROM periode_pendaftaran
            WHERE is_aktif = 1
        `);

        if (activePeriods.length !== 1) {
            return res.status(409).json({
                success: false,
                message: 'Sistem harus memiliki tepat satu periode aktif untuk menghapus shift.'
            });
        }

        const [result] = await db.execute(`
            DELETE FROM shift_praktikum
            WHERE id_shift = ? AND id_periode = ?
        `, [id, activePeriods[0].id_periode]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Shift tidak ditemukan pada periode aktif.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Shift berhasil dihapus.'
        });

    } catch (error) {
        console.error('Delete Shift Error:', error);

        if (isForeignKeyDeleteError(error)) {
            return res.status(409).json({
                success: false,
                message: 'Shift tidak dapat dihapus karena masih digunakan oleh pendaftaran atau pengajuan tukar shift.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menghapus shift.'
        });
    }
};
