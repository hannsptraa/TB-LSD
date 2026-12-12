import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../config/database.js';

// POST /api/auth/login
export const login = async (req, res) => {
    try {
        const { identifier, password } = req.body;

        // 1. Validasi input
        if (
            typeof identifier !== 'string' ||
            typeof password !== 'string' ||
            !identifier.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: 'Identitas dan password wajib diisi.'
            });
        }

        // 2. Pastikan JWT_SECRET tersedia
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET belum dikonfigurasi.');

            return res.status(500).json({
                success: false,
                message: 'Konfigurasi autentikasi belum tersedia.'
            });
        }

        const loginIdentifier = identifier.trim();

        // 3. Cari akun berdasarkan role dan identitas
        const query = `
            SELECT
                id_user,
                nomor_induk,
                nama,
                email,
                password_hash,
                role,
                status_aktif
            FROM users
            WHERE
                (role = 'mahasiswa' AND nomor_induk = ?)
                OR
                (role = 'koordinator' AND (nomor_induk = ? OR email = ?))
                OR
                (role = 'kepala_lab' AND nomor_induk = ?)
            LIMIT 1
        `;

        const [rows] = await db.execute(query, [
            loginIdentifier,
            loginIdentifier,
            loginIdentifier,
            loginIdentifier
        ]);

        const user = rows[0];

        // 4. Periksa keberadaan akun
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'Identitas atau password salah.'
            });
        }

        // 5. Periksa status akun
        if (Number(user.status_aktif) !== 1) {
            return res.status(403).json({
                success: false,
                message: 'Akun tidak aktif. Hubungi administrator.'
            });
        }

        // 6. Bandingkan password dengan hash database
        const passwordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordValid) {
            return res.status(401).json({
                success: false,
                message: 'Identitas atau password salah.'
            });
        }

        // 7. Buat JWT
        const token = jwt.sign(
            {
                id_user: user.id_user
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '8h',
                algorithm: 'HS256'
            }
        );

        // 8. Kirim hasil login
        return res.status(200).json({
            success: true,
            message: 'Login berhasil.',

            data: {
                token,

                user: {
                    id_user: user.id_user,
                    nomor_induk: user.nomor_induk,
                    nama: user.nama,
                    email: user.email,
                    role: user.role
                }
            }
        });

    } catch (error) {
        console.error('Login Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Terjadi kesalahan pada server.'
        });
    }
};