import db from '../config/database.js';

const isValidId = (value) => {
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0;
};

// =====================================================
// GET - NOTIFIKASI PENGGUNA LOGIN
// GET /api/notifikasi/me
// =====================================================

export const getMyNotifications = async (req, res) => {
    try {
        const idUser = Number(req.user?.id_user);

        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas pengguna tidak valid.'
            });
        }

        const [rows] = await db.execute(`
            SELECT
                id_notifikasi,
                id_krs,
                id_pendaftaran,
                id_pengajuan,
                pesan,
                status_baca,
                DATE_FORMAT(
                    created_at,
                    '%Y-%m-%d %H:%i:%s'
                ) AS created_at
            FROM notifikasi
            WHERE id_user = ?
            ORDER BY created_at DESC, id_notifikasi DESC
        `, [idUser]);

        const unreadCount = rows.filter(
            (item) => item.status_baca === 'belum_dibaca'
        ).length;

        return res.status(200).json({
            success: true,
            message: 'Notifikasi berhasil diambil.',
            data: {
                notifications: rows,
                unreadCount
            }
        });

    } catch (error) {
        console.error('Get My Notifications Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil notifikasi.'
        });
    }
};


// =====================================================
// PATCH - TANDAI SEMUA NOTIFIKASI SUDAH DIBACA
// PATCH /api/notifikasi/me/baca-semua
// =====================================================

export const markAllMyNotificationsRead = async (req, res) => {
    try {
        const idUser = Number(req.user?.id_user);

        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas pengguna tidak valid.'
            });
        }

        const [result] = await db.execute(`
            UPDATE notifikasi
            SET status_baca = 'sudah_dibaca'
            WHERE id_user = ?
              AND status_baca = 'belum_dibaca'
        `, [idUser]);

        return res.status(200).json({
            success: true,
            message: 'Semua notifikasi berhasil ditandai sudah dibaca.',
            data: {
                updatedCount: result.affectedRows
            }
        });

    } catch (error) {
        console.error('Mark All Notifications Read Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal memperbarui status notifikasi.'
        });
    }
};


// =====================================================
// GET - RIWAYAT PENDAFTARAN DAN TUKAR SHIFT
// GET /api/notifikasi/riwayat/me
// =====================================================

export const getMyActivityHistory = async (req, res) => {
    try {
        const idUser = Number(req.user?.id_user);

        if (!isValidId(idUser)) {
            return res.status(401).json({
                success: false,
                message: 'Identitas pengguna tidak valid.'
            });
        }

        // Pertahankan cakupan periode aktif seperti halaman sebelumnya.
        const [periods] = await db.execute(`
            SELECT id_periode
            FROM periode_pendaftaran
            WHERE is_aktif = 1
        `);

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
                    registrations: [],
                    swaps: []
                }
            });
        }

        const idPeriode = periods[0].id_periode;

        // Riwayat pendaftaran shift.
        const [registrationRows] = await db.execute(`
            SELECT
                ps.id_pendaftaran,
                ps.id_shift,
                DATE_FORMAT(
                    ps.created_at,
                    '%Y-%m-%d %H:%i:%s'
                ) AS created_at,

                mp.kode_mp,
                mp.nama_mp,

                s.hari,
                DATE_FORMAT(s.jam_mulai, '%H:%i') AS jam_mulai

            FROM pendaftaran_shift ps

            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = ps.id_krs_praktikum

            JOIN krs_semester k
                ON k.id_krs = kp.id_krs

            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp

            JOIN shift_praktikum s
                ON s.id_shift = ps.id_shift

            WHERE k.id_user = ?
              AND k.id_periode = ?

            ORDER BY ps.created_at DESC
        `, [idUser, idPeriode]);

        // Riwayat pengajuan tukar shift.
        const [swapRows] = await db.execute(`
            SELECT
                p.id_pengajuan,
                p.id_pendaftaran,
                p.id_shift_asal,
                p.id_shift AS id_shift_tujuan,
                p.alasan,
                p.status,
                p.catatan_keputusan,

                DATE_FORMAT(
                    p.created_at,
                    '%Y-%m-%d %H:%i:%s'
                ) AS created_at,

                mp.kode_mp,
                mp.nama_mp,

                asal.hari AS hari_asal,
                DATE_FORMAT(
                    asal.jam_mulai,
                    '%H:%i'
                ) AS jam_mulai_asal,

                tujuan.hari AS hari_tujuan,
                DATE_FORMAT(
                    tujuan.jam_mulai,
                    '%H:%i'
                ) AS jam_mulai_tujuan

            FROM pengajuan_tukar_shift p

            JOIN pendaftaran_shift ps
                ON ps.id_pendaftaran = p.id_pendaftaran

            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = ps.id_krs_praktikum

            JOIN krs_semester k
                ON k.id_krs = kp.id_krs

            JOIN mata_praktikum mp
                ON mp.id_mp = kp.id_mp

            LEFT JOIN shift_praktikum asal
                ON asal.id_shift = p.id_shift_asal

            LEFT JOIN shift_praktikum tujuan
                ON tujuan.id_shift = p.id_shift

            WHERE k.id_user = ?
              AND k.id_periode = ?

            ORDER BY p.created_at DESC
        `, [idUser, idPeriode]);

        const registrations = registrationRows.map((row) => ({
            ...row,
            id_pendaftaran: Number(row.id_pendaftaran),
            id_shift: Number(row.id_shift)
        }));

        const swaps = swapRows.map((row) => ({
            id_pengajuan: Number(row.id_pengajuan),
            id_pendaftaran: Number(row.id_pendaftaran),
            id_shift_asal: Number(row.id_shift_asal),
            id_shift_tujuan: Number(row.id_shift_tujuan),

            alasan: row.alasan,
            status: row.status,
            catatan_keputusan: row.catatan_keputusan,
            created_at: row.created_at,

            kode_mp: row.kode_mp,
            nama_mp: row.nama_mp,

            asal: {
                hari: row.hari_asal,
                jam_mulai: row.jam_mulai_asal
            },

            tujuan: {
                hari: row.hari_tujuan,
                jam_mulai: row.jam_mulai_tujuan
            }
        }));

        return res.status(200).json({
            success: true,
            message: 'Riwayat aktivitas berhasil diambil.',
            data: {
                registrations,
                swaps
            }
        });

    } catch (error) {
        console.error('Get My Activity History Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil riwayat aktivitas.'
        });
    }
};