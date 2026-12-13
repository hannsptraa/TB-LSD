import db from '../config/database.js';

// ======================================================
// HELPER
// ======================================================

const isValidId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

const normalizeDateTime = (value) => {
    if (typeof value !== 'string') return null;

    const match = value.trim().match(
        /^(\d{4})-(\d{2})-(\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/
    );

    if (!match) return null;

    const [, year, month, day, hour, minute] = match;
    const second = match[6] || '00';

    const date = new Date(Date.UTC(
        Number(year),
        Number(month) - 1,
        Number(day),
        Number(hour),
        Number(minute),
        Number(second)
    ));

    if (
        Number(year) < 1000 ||
        date.getUTCFullYear() !== Number(year) ||
        date.getUTCMonth() !== Number(month) - 1 ||
        date.getUTCDate() !== Number(day)
    ) {
        return null;
    }

    // Format yang diterima kolom DATETIME MySQL
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

const validatePeriod = (body) => {
    const tahunAjaran = String(body?.tahun_ajaran || '').trim();
    const semester = String(body?.semester || '').trim();

    const tanggalBuka = normalizeDateTime(body?.tanggal_buka);
    const tanggalTutup = normalizeDateTime(body?.tanggal_tutup);

    const yearMatch = tahunAjaran.match(/^(\d{4})\/(\d{4})$/);

    if (!yearMatch) {
        return {
            error: 'Format tahun ajaran harus YYYY/YYYY, contohnya 2026/2027.'
        };
    }

    if (Number(yearMatch[2]) !== Number(yearMatch[1]) + 1) {
        return {
            error: 'Tahun ajaran harus terdiri dari dua tahun berurutan.'
        };
    }

    if (!['Ganjil', 'Genap'].includes(semester)) {
        return {
            error: 'Semester harus Ganjil atau Genap.'
        };
    }

    if (!tanggalBuka || !tanggalTutup) {
        return {
            error: 'Tanggal dan jam buka/tutup harus valid.'
        };
    }

    // Database mensyaratkan tanggal tutup lebih besar dari tanggal buka
    if (tanggalTutup <= tanggalBuka) {
        return {
            error: 'Waktu tutup harus lebih besar dari waktu buka.'
        };
    }

    return {
        value: {
            tahun_ajaran: tahunAjaran,
            semester,
            tanggal_buka: tanggalBuka,
            tanggal_tutup: tanggalTutup
        }
    };
};

const isForeignKeyDeleteError = (error) =>
    error.code === 'ER_ROW_IS_REFERENCED_2' ||
    error.code === 'ER_ROW_IS_REFERENCED';

const PERIOD_SELECT = `
    SELECT
        id_periode,
        tahun_ajaran,
        semester,
        DATE_FORMAT(tanggal_buka, '%Y-%m-%dT%H:%i') AS tanggal_buka,
        DATE_FORMAT(tanggal_tutup, '%Y-%m-%dT%H:%i') AS tanggal_tutup,
        mode_override,
        is_aktif,
        CASE
            WHEN is_aktif = 0 THEN 'Tidak Aktif'
            WHEN mode_override = 'buka_manual' THEN 'Dibuka (Manual)'
            WHEN mode_override = 'tutup_manual' THEN 'Ditutup (Manual)'
            WHEN NOW() < tanggal_buka THEN 'Belum Dibuka'
            WHEN NOW() >= tanggal_tutup THEN 'Ditutup'
            ELSE 'Dibuka'
        END AS status_pendaftaran
    FROM periode_pendaftaran
`;

// Mengambil satu periode berdasarkan ID
const getPeriodById = async (id) => {
    const [rows] = await db.execute(
        `${PERIOD_SELECT} WHERE id_periode = ?`,
        [id]
    );

    return rows[0] || null;
};

// Memeriksa duplikasi tahun ajaran dan semester
const checkDuplicatePeriod = async (
    tahunAjaran,
    semester,
    excludeId = null
) => {
    let query = `
        SELECT id_periode
        FROM periode_pendaftaran
        WHERE tahun_ajaran = ?
        AND semester = ?
    `;

    const params = [tahunAjaran, semester];

    if (excludeId !== null) {
        query += ' AND id_periode <> ?';
        params.push(excludeId);
    }

    const [rows] = await db.execute(query, params);

    return rows.length > 0;
};


// ======================================================
// GET - DAFTAR PERIODE
// ======================================================

export const getAllPeriode = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            ${PERIOD_SELECT}
            ORDER BY tanggal_buka DESC, id_periode DESC
        `);

        return res.status(200).json({
            success: true,
            message: 'Data periode pendaftaran berhasil diambil.',
            data: rows
        });

    } catch (error) {
        console.error('Get Periode Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil data periode pendaftaran.'
        });
    }
};


// ======================================================
// POST - TAMBAH PERIODE
// ======================================================

export const createPeriode = async (req, res) => {
    try {
        const validation = validatePeriod(req.body);

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const data = validation.value;

        const isDuplicate = await checkDuplicatePeriod(
            data.tahun_ajaran,
            data.semester
        );

        if (isDuplicate) {
            return res.status(409).json({
                success: false,
                message: 'Periode untuk tahun ajaran dan semester tersebut sudah tersedia.'
            });
        }

        const [result] = await db.execute(`
            INSERT INTO periode_pendaftaran (
                tahun_ajaran,
                semester,
                tanggal_buka,
                tanggal_tutup,
                mode_override,
                is_aktif
            )
            VALUES (?, ?, ?, ?, 'otomatis', 0)
        `, [
            data.tahun_ajaran,
            data.semester,
            data.tanggal_buka,
            data.tanggal_tutup
        ]);

        const periode = await getPeriodById(result.insertId);

        return res.status(201).json({
            success: true,
            message: 'Periode pendaftaran berhasil ditambahkan.',
            data: periode
        });

    } catch (error) {
        console.error('Create Periode Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'Periode dengan tahun ajaran dan semester tersebut sudah tersedia.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menambahkan periode pendaftaran.'
        });
    }
};


// ======================================================
// PUT - EDIT PERIODE
// ======================================================

export const updatePeriode = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID periode tidak valid.'
            });
        }

        const validation = validatePeriod(req.body);

        if (validation.error) {
            return res.status(400).json({
                success: false,
                message: validation.error
            });
        }

        const data = validation.value;

        const existing = await getPeriodById(id);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Periode pendaftaran tidak ditemukan.'
            });
        }

        const isDuplicate = await checkDuplicatePeriod(
            data.tahun_ajaran,
            data.semester,
            id
        );

        if (isDuplicate) {
            return res.status(409).json({
                success: false,
                message: 'Tahun ajaran dan semester tersebut sudah digunakan.'
            });
        }

        await db.execute(`
            UPDATE periode_pendaftaran
            SET
                tahun_ajaran = ?,
                semester = ?,
                tanggal_buka = ?,
                tanggal_tutup = ?
            WHERE id_periode = ?
        `, [
            data.tahun_ajaran,
            data.semester,
            data.tanggal_buka,
            data.tanggal_tutup,
            id
        ]);

        const periode = await getPeriodById(id);

        return res.status(200).json({
            success: true,
            message: 'Periode pendaftaran berhasil diperbarui.',
            data: periode
        });

    } catch (error) {
        console.error('Update Periode Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui periode pendaftaran.'
        });
    }
};


// ======================================================
// PATCH - AKTIFKAN PERIODE
// ======================================================

export const activatePeriode = async (req, res) => {
    const id = Number(req.params.id);
    let connection;

    try {
        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID periode tidak valid.'
            });
        }

        connection = await db.getConnection();

        await connection.beginTransaction();

        // Kunci data periode selama proses aktivasi
        await connection.execute(`
            SELECT id_periode
            FROM periode_pendaftaran
            FOR UPDATE
        `);

        const [existing] = await connection.execute(`
            SELECT id_periode
            FROM periode_pendaftaran
            WHERE id_periode = ?
        `, [id]);

        if (existing.length === 0) {
            await connection.rollback();

            return res.status(404).json({
                success: false,
                message: 'Periode pendaftaran tidak ditemukan.'
            });
        }

        // Nonaktifkan semua periode sebelumnya
        await connection.execute(`
            UPDATE periode_pendaftaran
            SET is_aktif = 0
        `);

        // Aktifkan periode yang dipilih
        await connection.execute(`
            UPDATE periode_pendaftaran
            SET is_aktif = 1
            WHERE id_periode = ?
        `, [id]);

        await connection.commit();

        const periode = await getPeriodById(id);

        return res.status(200).json({
            success: true,
            message: 'Periode pendaftaran berhasil diaktifkan.',
            data: periode
        });

    } catch (error) {
        if (connection) {
            await connection.rollback().catch(() => { });
        }

        console.error('Activate Periode Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengaktifkan periode pendaftaran.'
        });

    } finally {
        if (connection) {
            connection.release();
        }
    }
};


// ======================================================
// PATCH - UBAH MODE PENDAFTARAN
// ======================================================

export const updateModePeriode = async (req, res) => {
    try {
        const id = Number(req.params.id);
        const mode = req.body?.mode_override;

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID periode tidak valid.'
            });
        }

        const allowedModes = [
            'otomatis',
            'buka_manual',
            'tutup_manual'
        ];

        if (!allowedModes.includes(mode)) {
            return res.status(400).json({
                success: false,
                message: 'Mode pendaftaran tidak valid.'
            });
        }

        const existing = await getPeriodById(id);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Periode pendaftaran tidak ditemukan.'
            });
        }

        await db.execute(`
            UPDATE periode_pendaftaran
            SET mode_override = ?
            WHERE id_periode = ?
        `, [mode, id]);

        const periode = await getPeriodById(id);

        return res.status(200).json({
            success: true,
            message: 'Mode pendaftaran berhasil diperbarui.',
            data: periode
        });

    } catch (error) {
        console.error('Update Mode Periode Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengubah mode pendaftaran.'
        });
    }
};


// ======================================================
// DELETE - HAPUS PERIODE
// ======================================================

export const deletePeriode = async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!isValidId(id)) {
            return res.status(400).json({
                success: false,
                message: 'ID periode tidak valid.'
            });
        }

        const existing = await getPeriodById(id);

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: 'Periode pendaftaran tidak ditemukan.'
            });
        }

        if (Number(existing.is_aktif) === 1) {
            return res.status(409).json({
                success: false,
                message: 'Periode yang sedang aktif tidak dapat dihapus.'
            });
        }

        const [result] = await db.execute(`
            DELETE FROM periode_pendaftaran
            WHERE id_periode = ?
        `, [id]);

        if (result.affectedRows === 0) {
            return res.status(404).json({
                success: false,
                message: 'Periode pendaftaran tidak ditemukan.'
            });
        }

        return res.status(200).json({
            success: true,
            message: 'Periode pendaftaran berhasil dihapus.'
        });

    } catch (error) {
        console.error('Delete Periode Error:', error);

        if (isForeignKeyDeleteError(error)) {
            return res.status(409).json({
                success: false,
                message: 'Periode tidak dapat dihapus karena masih digunakan oleh data lain.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal menghapus periode pendaftaran.'
        });
    }
};


// GET /api/periode-pendaftaran/publik/aktif
export const getActivePeriodePublic = async (req, res) => {
    try {
        const [rows] = await db.execute(`
            SELECT
                id_periode,
                semester,
                tahun_ajaran,
                DATE_FORMAT(tanggal_buka, '%Y-%m-%dT%H:%i') AS tanggal_buka,
                DATE_FORMAT(tanggal_tutup, '%Y-%m-%dT%H:%i') AS tanggal_tutup,
                mode_override,
                is_aktif
            FROM periode_pendaftaran
            WHERE is_aktif = 1
            ORDER BY id_periode DESC
            LIMIT 1
        `);

        return res.status(200).json({
            success: true,
            data: rows[0] || null
        });

    } catch (error) {
        console.error('Get Active Periode Public Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil periode akademik aktif.'
        });
    }
};
