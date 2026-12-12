import jwt from 'jsonwebtoken';
import db from '../config/database.js';

// Memeriksa token setiap request yang dilindungi
export const authenticateToken = async (req, res, next) => {

    try {
        // 1. Ambil Authorization Header
        const authHeader = req.headers.authorization || '';

        const [scheme, token] = authHeader.split(' ');

        if (scheme !== 'Bearer' || !token) {
            return res.status(401).json({
                success: false,
                message: 'Token autentikasi tidak ditemukan.'
            });
        }

        // 2. Verifikasi token
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ['HS256']
            }
        );

        // 3. Periksa kembali akun ke database
        const [rows] = await db.execute(
            `SELECT
                id_user,
                nomor_induk,
                nama,
                email,
                role,
                status_aktif
             FROM users
             WHERE id_user = ?
             LIMIT 1`,
            [decoded.id_user]
        );

        const user = rows[0];

        // 4. Pastikan akun masih aktif
        if (!user || Number(user.status_aktif) !== 1) {
            return res.status(401).json({
                success: false,
                message: 'Akun tidak ditemukan atau sudah tidak aktif.'
            });
        }

        // 5. Simpan informasi pengguna pada request
        req.user = {
            id_user: user.id_user,
            nomor_induk: user.nomor_induk,
            nama: user.nama,
            email: user.email,
            role: user.role
        };

        // 6. Lanjutkan ke endpoint berikutnya
        return next();

    } catch (error) {

        if (
            error.name === 'TokenExpiredError' ||
            error.name === 'JsonWebTokenError' ||
            error.name === 'NotBeforeError'
        ) {
            return res.status(401).json({
                success: false,
                message: 'Token tidak valid atau sudah kedaluwarsa.'
            });
        }

        console.error('Authentication Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan autentikasi.'
        });
    }
};