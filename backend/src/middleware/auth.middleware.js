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
                message: 'Token autentikasi tidak ditemukan.',
                data: null
            });
        }

        if (!process.env.JWT_SECRET) {
            return res.status(500).json({
                success: false,
                message: 'Konfigurasi autentikasi belum tersedia.',
                data: null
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

        if (
            !Number.isSafeInteger(decoded.id_user) ||
            decoded.id_user <= 0 ||
            typeof decoded.jti !== 'string'
        ) {
            return res.status(401).json({
                success: false,
                message: 'Token tidak valid. Silakan login kembali.',
                data: null
            });
        }

        // 3. Pastikan token masih terdaftar dan belum dicabut.
        const [rows] = await db.execute(
            `SELECT
                u.id_user,
                u.nomor_induk,
                u.nama,
                u.email,
                u.role,
                u.status_aktif,
                s.jti
             FROM auth_sessions AS s
             INNER JOIN users AS u ON u.id_user = s.id_user
             WHERE s.jti = ?
               AND s.id_user = ?
               AND s.revoked_at IS NULL
               AND s.expires_at > UTC_TIMESTAMP()
               AND u.status_aktif = 1
             LIMIT 1`,
            [decoded.jti, decoded.id_user]
        );

        const user = rows[0];

        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Sesi tidak valid atau akun tidak aktif. Silakan login kembali.',
                data: null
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
        req.authSession = {
            id_user: user.id_user,
            jti: user.jti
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
                message: error.name === 'TokenExpiredError'
                    ? 'Sesi telah kedaluwarsa. Silakan login kembali.'
                    : 'Token tidak valid. Silakan login kembali.',
                data: null
            });
        }

        console.error('Authentication Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan autentikasi.',
            data: null
        });
    }
};