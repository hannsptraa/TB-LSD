
import bcrypt from 'bcryptjs';
import db from '../config/database.js';

const ALLOWED_ROLES = [
    'mahasiswa',
    'koordinator',
    'kepala_lab'
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Mengambil seluruh akun pengguna
export const getUsers = async (req, res) => {
    try {
        const [users] = await db.execute(`
            SELECT
                id_user,
                nomor_induk,
                nama,
                email,
                role,
                status_aktif,
                created_at,
                updated_at
            FROM users
            ORDER BY id_user ASC
        `);

        return res.status(200).json({
            success: true,
            message: 'Daftar pengguna berhasil diambil.',
            data: users
        });

    } catch (error) {
        console.error('Get Users Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil daftar pengguna.'
        });
    }
};


// Menambahkan akun pengguna baru
export const createUser = async (req, res) => {
    try {
        const {
            nomor_induk,
            nama,
            email,
            role,
            password
        } = req.body || {};

        const nomorInduk = String(nomor_induk || '').trim();
        const namaUser = String(nama || '').trim();
        const emailUser = String(email || '').trim().toLowerCase() || null;

        // Validasi identitas dan nama
        if (!nomorInduk || !namaUser) {
            return res.status(400).json({
                success: false,
                message: 'NIM/NIP dan nama lengkap wajib diisi.'
            });
        }

        if (nomorInduk.length > 20 || namaUser.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Panjang NIM/NIP atau nama melebihi batas database.'
            });
        }

        // Validasi role
        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Role pengguna tidak valid.'
            });
        }

        // Email wajib untuk koordinator
        if (role === 'koordinator' && !emailUser) {
            return res.status(400).json({
                success: false,
                message: 'Email wajib diisi untuk akun koordinator.'
            });
        }

        if (
            emailUser &&
            (emailUser.length > 100 || !EMAIL_REGEX.test(emailUser))
        ) {
            return res.status(400).json({
                success: false,
                message: 'Format email tidak valid.'
            });
        }

        // Password wajib untuk akun baru
        if (
            typeof password !== 'string' ||
            password.length < 8 ||
            Buffer.byteLength(password, 'utf8') > 72
        ) {
            return res.status(400).json({
                success: false,
                message: 'Password wajib diisi minimal 8 karakter dan maksimal 72 byte.'
            });
        }

        // Periksa duplikasi nomor induk dan email
        let duplicateQuery;
        let duplicateParams;

        if (emailUser) {
            duplicateQuery = `
                SELECT id_user
                FROM users
                WHERE nomor_induk = ? OR email = ?
                LIMIT 1
            `;
            duplicateParams = [nomorInduk, emailUser];
        } else {
            duplicateQuery = `
                SELECT id_user
                FROM users
                WHERE nomor_induk = ?
                LIMIT 1
            `;
            duplicateParams = [nomorInduk];
        }

        const [existingUsers] = await db.execute(
            duplicateQuery,
            duplicateParams
        );

        if (existingUsers.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'NIM/NIP atau email sudah terdaftar.'
            });
        }

        // Hash password sebelum disimpan
        const passwordHash = await bcrypt.hash(password, 10);

        const [result] = await db.execute(`
            INSERT INTO users (
                nomor_induk,
                nama,
                email,
                password_hash,
                role,
                status_aktif
            )
            VALUES (?, ?, ?, ?, ?, 1)
        `, [
            nomorInduk,
            namaUser,
            emailUser,
            passwordHash,
            role
        ]);

        // Ambil data akun tanpa password hash
        const [newUsers] = await db.execute(`
            SELECT
                id_user,
                nomor_induk,
                nama,
                email,
                role,
                status_aktif
            FROM users
            WHERE id_user = ?
        `, [result.insertId]);

        return res.status(201).json({
            success: true,
            message: 'Akun pengguna berhasil dibuat.',
            data: newUsers[0]
        });

    } catch (error) {
        console.error('Create User Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'NIM/NIP atau email sudah digunakan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal membuat akun pengguna.'
        });
    }
};


// Mengedit informasi akun pengguna
export const updateUser = async (req, res) => {
    try {
        const idUser = Number(req.params.id);

        if (!Number.isSafeInteger(idUser) || idUser <= 0) {
            return res.status(400).json({
                success: false,
                message: 'ID pengguna tidak valid.'
            });
        }

        const {
            nomor_induk,
            nama,
            email,
            role,
            password
        } = req.body || {};

        const nomorInduk = String(nomor_induk || '').trim();
        const namaUser = String(nama || '').trim();
        const emailUser = String(email || '').trim().toLowerCase() || null;

        if (!nomorInduk || !namaUser) {
            return res.status(400).json({
                success: false,
                message: 'NIM/NIP dan nama lengkap wajib diisi.'
            });
        }

        if (nomorInduk.length > 20 || namaUser.length > 100) {
            return res.status(400).json({
                success: false,
                message: 'Panjang NIM/NIP atau nama melebihi batas database.'
            });
        }

        if (!ALLOWED_ROLES.includes(role)) {
            return res.status(400).json({
                success: false,
                message: 'Role pengguna tidak valid.'
            });
        }

        if (role === 'koordinator' && !emailUser) {
            return res.status(400).json({
                success: false,
                message: 'Email wajib diisi untuk akun koordinator.'
            });
        }

        if (
            emailUser &&
            (emailUser.length > 100 || !EMAIL_REGEX.test(emailUser))
        ) {
            return res.status(400).json({
                success: false,
                message: 'Format email tidak valid.'
            });
        }

        // Pastikan akun tersedia
        const [users] = await db.execute(
            'SELECT id_user FROM users WHERE id_user = ?',
            [idUser]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pengguna tidak ditemukan.'
            });
        }

        // Periksa apakah identitas digunakan akun lain
        let duplicateQuery;
        let duplicateParams;

        if (emailUser) {
            duplicateQuery = `
                SELECT id_user
                FROM users
                WHERE (nomor_induk = ? OR email = ?)
                  AND id_user <> ?
                LIMIT 1
            `;
            duplicateParams = [nomorInduk, emailUser, idUser];
        } else {
            duplicateQuery = `
                SELECT id_user
                FROM users
                WHERE nomor_induk = ?
                  AND id_user <> ?
                LIMIT 1
            `;
            duplicateParams = [nomorInduk, idUser];
        }

        const [duplicates] = await db.execute(
            duplicateQuery,
            duplicateParams
        );

        if (duplicates.length > 0) {
            return res.status(409).json({
                success: false,
                message: 'NIM/NIP atau email sudah digunakan akun lain.'
            });
        }

        // Password hanya diperbarui jika diisi
        const updatePassword =
            password !== undefined && password !== null && password !== '';

        if (updatePassword) {
            if (
                typeof password !== 'string' ||
                password.length < 8 ||
                Buffer.byteLength(password, 'utf8') > 72
            ) {
                return res.status(400).json({
                    success: false,
                    message: 'Password baru minimal 8 karakter dan maksimal 72 byte.'
                });
            }

            const passwordHash = await bcrypt.hash(password, 10);

            await db.execute(`
                UPDATE users
                SET
                    nomor_induk = ?,
                    nama = ?,
                    email = ?,
                    role = ?,
                    password_hash = ?
                WHERE id_user = ?
            `, [
                nomorInduk,
                namaUser,
                emailUser,
                role,
                passwordHash,
                idUser
            ]);

        } else {
            await db.execute(`
                UPDATE users
                SET
                    nomor_induk = ?,
                    nama = ?,
                    email = ?,
                    role = ?
                WHERE id_user = ?
            `, [
                nomorInduk,
                namaUser,
                emailUser,
                role,
                idUser
            ]);
        }

        const [updatedUsers] = await db.execute(`
            SELECT
                id_user,
                nomor_induk,
                nama,
                email,
                role,
                status_aktif
            FROM users
            WHERE id_user = ?
        `, [idUser]);

        return res.status(200).json({
            success: true,
            message: 'Data pengguna berhasil diperbarui.',
            data: updatedUsers[0]
        });

    } catch (error) {
        console.error('Update User Error:', error);

        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({
                success: false,
                message: 'NIM/NIP atau email sudah digunakan.'
            });
        }

        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui data pengguna.'
        });
    }
};


// Mengubah status aktif/nonaktif pengguna
export const updateUserStatus = async (req, res) => {
    try {
        const idUser = Number(req.params.id);
        const statusAktif = Number(req.body?.status_aktif);

        if (!Number.isSafeInteger(idUser) || idUser <= 0) {
            return res.status(400).json({
                success: false,
                message: 'ID pengguna tidak valid.'
            });
        }

        if (![0, 1].includes(statusAktif)) {
            return res.status(400).json({
                success: false,
                message: 'Status akun hanya boleh 0 atau 1.'
            });
        }

        const [users] = await db.execute(
            'SELECT id_user FROM users WHERE id_user = ?',
            [idUser]
        );

        if (users.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Pengguna tidak ditemukan.'
            });
        }

        await db.execute(`
            UPDATE users
            SET status_aktif = ?
            WHERE id_user = ?
        `, [statusAktif, idUser]);

        const [updatedUsers] = await db.execute(`
            SELECT
                id_user,
                nomor_induk,
                nama,
                email,
                role,
                status_aktif
            FROM users
            WHERE id_user = ?
        `, [idUser]);

        return res.status(200).json({
            success: true,
            message: statusAktif === 1
                ? 'Akun berhasil diaktifkan.'
                : 'Akun berhasil dinonaktifkan.',
            data: updatedUsers[0]
        });

    } catch (error) {
        console.error('Update User Status Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengubah status akun.'
        });
    }
};
