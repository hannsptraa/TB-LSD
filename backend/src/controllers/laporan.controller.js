import db from '../config/database.js';

// GET - Rekap pemerataan praktikan per shift
export const getRekapPemerataanShift = async (req, res) => {
    try {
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
                'Belum ada periode pendaftaran yang aktif.';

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
                    FIELD(
                        v.hari,
                        'Senin',
                        'Selasa',
                        'Rabu',
                        'Kamis',
                        'Jumat',
                        'Sabtu'
                    ),
                    v.jam_mulai
            `, [activePeriod.id_periode]);

            shifts = shiftRows;
        }

        return res.status(200).json({
            success: true,
            message: 'Rekap pemerataan shift berhasil diambil.',
            data: {
                activePeriod,
                activePeriodWarning,
                shifts
            }
        });

    } catch (error) {
        console.error('Get Rekap Pemerataan Shift Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil rekap pemerataan shift.'
        });
    }
};