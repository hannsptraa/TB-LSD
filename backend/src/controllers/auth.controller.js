import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import db from '../config/database.js';
import {
    clearFailedLogins,
    recordFailedLogin
} from '../utils/login-rate-limit.js';

const getLoginIp = (req) => req.ip || req.socket.remoteAddress || null;

const writeLoginAudit = async ({
    idUser = null,
    identifier,
    ipAddress,
    status,
    reason = null
}) => {
    await db.execute(
        `INSERT INTO login_audit_logs (
            id_user, identitas_dicoba, ip_address, status, alasan
         )
         VALUES (?, ?, ?, ?, ?)`,
        [
            idUser,
            identifier.slice(0, 100),
            ipAddress?.slice(0, 45) || null,
            status,
            reason
        ]
    );
};

const failedLoginResponse = (res, ipAddress, identifier, statusCode, message) => {
    const limit = recordFailedLogin(ipAddress || 'unknown', identifier);

    if (limit.limited) {
        res.set('Retry-After', String(limit.retryAfterSeconds));
        return res.status(429).json({
            success: false,
            message: `Terlalu banyak percobaan login gagal. Coba lagi dalam ${Math.ceil(limit.retryAfterSeconds / 60)} menit.`,
            data: null
        });
    }

    return res.status(statusCode).json({
        success: false,
        message,
        data: null
    });
};

// POST /api/auth/login
export const login = async (req, res) => {
    try {
        const { identifier, password } = req.body || {};
        const attemptedIdentifier = typeof identifier === 'string'
            ? identifier.trim().slice(0, 100)
            : '';
        const ipAddress = getLoginIp(req);

        // 1. Validasi input
        if (
            typeof identifier !== 'string' ||
            typeof password !== 'string' ||
            !identifier.trim() ||
            !password
        ) {
            await writeLoginAudit({
                identifier: attemptedIdentifier,
                ipAddress,
                status: 'gagal',
                reason: 'input_tidak_valid'
            });
            return res.status(400).json({
                success: false,
                message: 'Identitas dan password wajib diisi.',
                data: null
            });
        }

        // 2. Pastikan JWT_SECRET tersedia
        if (!process.env.JWT_SECRET) {
            console.error('JWT_SECRET belum dikonfigurasi.');

            return res.status(500).json({
                success: false,
                message: 'Konfigurasi autentikasi belum tersedia.',
                data: null
            });
        }

        const loginIdentifier = identifier.trim();

        // 3. Cari akun berdasarkan NIM/NIP atau email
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
            WHERE nomor_induk = ? OR email = ?
            LIMIT 1
        `;

        const [rows] = await db.execute(query, [
            loginIdentifier,
            loginIdentifier
        ]);

        const user = rows[0];

        // 4. Periksa keberadaan akun
        if (!user) {
            await writeLoginAudit({
                identifier: attemptedIdentifier,
                ipAddress,
                status: 'gagal',
                reason: 'kredensial_salah'
            });
            return failedLoginResponse(
                res,
                ipAddress,
                loginIdentifier,
                401,
                'Identitas atau password salah.'
            );
        }

        // 5. Bandingkan password dengan hash database
        const passwordValid = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordValid) {
            await writeLoginAudit({
                idUser: user.id_user,
                identifier: attemptedIdentifier,
                ipAddress,
                status: 'gagal',
                reason: 'kredensial_salah'
            });
            return failedLoginResponse(
                res,
                ipAddress,
                loginIdentifier,
                401,
                'Identitas atau password salah.'
            );
        }

        // 6. Periksa status akun (setelah password terbukti benar)
        if (Number(user.status_aktif) !== 1) {
            await writeLoginAudit({
                idUser: user.id_user,
                identifier: attemptedIdentifier,
                ipAddress,
                status: 'gagal',
                reason: 'akun_tidak_aktif'
            });
            return failedLoginResponse(
                res,
                ipAddress,
                loginIdentifier,
                403,
                'Akun tidak aktif. Hubungi administrator.'
            );
        }

        // 7. Buat JWT dan daftarkan sesi agar logout dapat mencabut token.
        const jti = randomUUID();
        const token = jwt.sign(
            {
                id_user: user.id_user
            },
            process.env.JWT_SECRET,
            {
                expiresIn: process.env.JWT_EXPIRES_IN || '8h',
                algorithm: 'HS256',
                jwtid: jti
            }
        );

        const decodedToken = jwt.decode(token);
        const expiresAt = new Date(decodedToken.exp * 1000)
            .toISOString()
            .slice(0, 19)
            .replace('T', ' ');

        const connection = await db.getConnection();
        try {
            await connection.beginTransaction();
            await connection.execute(
                `INSERT INTO auth_sessions (jti, id_user, expires_at)
                 VALUES (?, ?, ?)`,
                [jti, user.id_user, expiresAt]
            );
            await connection.execute(
                `INSERT INTO login_audit_logs (
                    id_user, identitas_dicoba, ip_address, status, alasan
                 )
                 VALUES (?, ?, ?, 'berhasil', NULL)`,
                [
                    user.id_user,
                    attemptedIdentifier,
                    ipAddress?.slice(0, 45) || null
                ]
            );
            await connection.commit();
        } catch (error) {
            await connection.rollback();
            throw error;
        } finally {
            connection.release();
        }

        clearFailedLogins(ipAddress || 'unknown', loginIdentifier);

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
            message: 'Terjadi kesalahan pada server.',
            data: null
        });
    }
};

// POST /api/auth/logout
export const logout = async (req, res) => {
    try {
        await db.execute(
            `UPDATE auth_sessions
             SET revoked_at = UTC_TIMESTAMP()
             WHERE jti = ? AND id_user = ? AND revoked_at IS NULL`,
            [req.authSession.jti, req.authSession.id_user]
        );

        return res.status(200).json({
            success: true,
            message: 'Logout berhasil.',
            data: {
                loggedOut: true
            }
        });
    } catch (error) {
        console.error('Logout Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mencabut sesi di server.',
            data: null
        });
    }
};