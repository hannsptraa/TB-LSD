import db from '../config/database.js';

export const getRecentAuditLogs = async (req, res) => {
    const rawLimit = req.query.limit ?? '6';
    const limit = Number(rawLimit);

    if (!Number.isInteger(limit) || limit < 1 || limit > 20) {
        return res.status(400).json({
            success: false,
            message: 'Parameter limit harus berupa bilangan bulat antara 1 dan 20.',
            data: null
        });
    }

    try {
        const [logs] = await db.execute(
            `SELECT id_log, aksi, keterangan, created_at
             FROM audit_logs
             ORDER BY created_at DESC, id_log DESC
             LIMIT ?`,
            [limit]
        );

        return res.status(200).json({
            success: true,
            message: 'Log aktivitas terbaru berhasil diambil.',
            data: { logs }
        });
    } catch (error) {
        console.error('Get Recent Audit Logs Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil log aktivitas terbaru.',
            data: null
        });
    }
};
