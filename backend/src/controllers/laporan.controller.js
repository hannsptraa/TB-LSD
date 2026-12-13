import PDFDocument from 'pdfkit';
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


// GET - Daftar peserta berdasarkan shift
export const getPesertaShift = async (req, res) => {
    try {
        const idShift = Number(req.params.id_shift);

        if (!Number.isSafeInteger(idShift) || idShift <= 0) {
            return res.status(400).json({
                success: false,
                message: 'ID shift tidak valid.'
            });
        }

        // Pastikan hanya ada satu periode aktif
        const [activePeriods] = await db.execute(`
            SELECT id_periode
            FROM periode_pendaftaran
            WHERE is_aktif = 1
            ORDER BY id_periode DESC
        `);

        if (activePeriods.length !== 1) {
            return res.status(409).json({
                success: false,
                message: activePeriods.length === 0
                    ? 'Tidak ada periode pendaftaran yang aktif.'
                    : 'Terdapat lebih dari satu periode aktif.'
            });
        }

        const activePeriodId = activePeriods[0].id_periode;

        // Pastikan shift merupakan bagian dari periode aktif
        const [shiftRows] = await db.execute(`
            SELECT
                s.id_shift,
                s.id_periode,
                s.id_mp,
                s.id_ruang,
                s.hari,
                DATE_FORMAT(s.jam_mulai, '%H:%i') AS jam_mulai,
                DATE_FORMAT(s.jam_selesai, '%H:%i') AS jam_selesai,
                s.kuota,
                v.terisi,
                v.sisa_kuota,
                v.status_shift,
                mp.kode_mp,
                mp.nama_mp,
                r.nama_ruang,
                r.kapasitas_kursi
            FROM shift_praktikum s
            JOIN v_kuota_shift v
                ON v.id_shift = s.id_shift
            JOIN mata_praktikum mp
                ON mp.id_mp = s.id_mp
            JOIN ruang_lab r
                ON r.id_ruang = s.id_ruang
            WHERE s.id_shift = ?
              AND s.id_periode = ?
            LIMIT 1
        `, [idShift, activePeriodId]);

        if (shiftRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Shift tidak ditemukan pada periode aktif.'
            });
        }

        // Ambil peserta melalui relasi pendaftaran, KRS, dan users
        const [participants] = await db.execute(`
            SELECT
                p.id_pendaftaran,
                p.created_at,
                u.nomor_induk,
                u.nama,
                u.email
            FROM pendaftaran_shift p
            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = p.id_krs_praktikum
            JOIN krs_semester ks
                ON ks.id_krs = kp.id_krs
            JOIN users u
                ON u.id_user = ks.id_user
            WHERE p.id_shift = ?
            ORDER BY
                p.created_at ASC,
                p.id_pendaftaran ASC
        `, [idShift]);

        return res.status(200).json({
            success: true,
            message: 'Daftar peserta shift berhasil diambil.',
            data: {
                shift: shiftRows[0],
                participants
            }
        });

    } catch (error) {
        console.error('Get Peserta Shift Error:', error);

        return res.status(500).json({
            success: false,
            message: 'Gagal mengambil daftar peserta shift.'
        });
    }
};


// GET - Export daftar peserta shift ke PDF
export const exportPesertaShiftPdf = async (req, res) => {
    try {
        const idShift = Number(req.params.id_shift);

        if (!Number.isSafeInteger(idShift) || idShift <= 0) {
            return res.status(400).json({
                success: false,
                message: 'ID shift tidak valid.'
            });
        }

        // Pastikan hanya ada satu periode aktif
        const [activePeriods] = await db.execute(`
            SELECT
                id_periode,
                tahun_ajaran,
                semester
            FROM periode_pendaftaran
            WHERE is_aktif = 1
            ORDER BY id_periode DESC
        `);

        if (activePeriods.length !== 1) {
            return res.status(409).json({
                success: false,
                message: activePeriods.length === 0
                    ? 'Tidak ada periode pendaftaran yang aktif.'
                    : 'Terdapat lebih dari satu periode aktif.'
            });
        }

        const activePeriod = activePeriods[0];

        // Ambil informasi shift
        const [shiftRows] = await db.execute(`
            SELECT
                s.id_shift,
                s.id_periode,
                s.hari,
                DATE_FORMAT(s.jam_mulai, '%H:%i') AS jam_mulai,
                DATE_FORMAT(s.jam_selesai, '%H:%i') AS jam_selesai,
                s.kuota,
                v.terisi,
                mp.kode_mp,
                mp.nama_mp,
                r.nama_ruang
            FROM shift_praktikum s
            JOIN v_kuota_shift v
                ON v.id_shift = s.id_shift
            JOIN mata_praktikum mp
                ON mp.id_mp = s.id_mp
            JOIN ruang_lab r
                ON r.id_ruang = s.id_ruang
            WHERE s.id_shift = ?
              AND s.id_periode = ?
            LIMIT 1
        `, [idShift, activePeriod.id_periode]);

        if (shiftRows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Shift tidak ditemukan pada periode aktif.'
            });
        }

        const shift = shiftRows[0];

        // Ambil daftar peserta dari database
        const [participants] = await db.execute(`
            SELECT
                p.id_pendaftaran,
                DATE_FORMAT(
                    p.created_at,
                    '%d-%m-%Y %H:%i'
                ) AS waktu_terdaftar,
                u.nomor_induk,
                u.nama,
                u.email
            FROM pendaftaran_shift p
            JOIN krs_praktikum kp
                ON kp.id_krs_praktikum = p.id_krs_praktikum
            JOIN krs_semester ks
                ON ks.id_krs = kp.id_krs
            JOIN users u
                ON u.id_user = ks.id_user
            WHERE p.id_shift = ?
            ORDER BY
                p.created_at ASC,
                p.id_pendaftaran ASC
        `, [idShift]);

        // Nama file PDF
        const safeKode = String(shift.kode_mp || 'praktikum')
            .replace(/[^a-zA-Z0-9_-]/g, '_');

        const filename =
            `daftar_peserta_${safeKode}_shift_${idShift}.pdf`;

        // Siapkan response PDF
        const doc = new PDFDocument({
            size: 'A4',
            layout: 'landscape',
            margins: {
                top: 40,
                bottom: 40,
                left: 40,
                right: 40
            },
            info: {
                Title: 'Daftar Peserta Praktikum',
                Author: 'JadwalPrak'
            }
        });

        doc.on('error', (error) => {
            console.error('PDF Generation Error:', error);

            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: 'Gagal membuat file PDF.'
                });
            } else if (!res.destroyed) {
                res.destroy(error);
            }
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${filename}"`
        );
        res.setHeader('Cache-Control', 'no-store');

        doc.pipe(res);

        // Judul laporan
        doc
            .font('Helvetica-Bold')
            .fontSize(16)
            .fillColor('#0F172A')
            .text('DAFTAR PESERTA PRAKTIKUM', {
                align: 'center'
            });

        doc.moveDown(1);

        // Informasi periode dan shift
        doc
            .font('Helvetica')
            .fontSize(10)
            .fillColor('#334155')
            .text(
                `Periode: ${activePeriod.semester} ${activePeriod.tahun_ajaran}`
            )
            .text(
                `Mata Praktikum: ${shift.nama_mp} (${shift.kode_mp})`
            )
            .text(
                `Shift: ${shift.id_shift} | ${shift.hari}, ${shift.jam_mulai}–${shift.jam_selesai}`
            )
            .text(
                `Ruang: ${shift.nama_ruang} | Kuota: ${shift.kuota} | Terdaftar: ${participants.length} mahasiswa`
            );

        doc.moveDown(1);

        // Konfigurasi tabel
        const left = 40;
        const bottom = doc.page.height - 40;
        const headerHeight = 26;
        const rowHeight = 28;

        const columns = [
            { label: 'No', width: 32 },
            { label: 'NIM', width: 90 },
            { label: 'Nama Praktikan', width: 180 },
            { label: 'Email', width: 280 },
            { label: 'Waktu Terdaftar', width: 179 }
        ];

        const drawTableHeader = () => {
            const y = doc.y;
            let x = left;

            columns.forEach((column, index) => {
                doc
                    .rect(x, y, column.width, headerHeight)
                    .fillAndStroke('#F1F5F9', '#CBD5E1');

                doc
                    .font('Helvetica-Bold')
                    .fontSize(8)
                    .fillColor('#334155')
                    .text(
                        column.label,
                        x + 5,
                        y + 9,
                        {
                            width: column.width - 10,
                            lineBreak: false,
                            ellipsis: true,
                            align: index === 0 ? 'center' : 'left'
                        }
                    );

                x += column.width;
            });

            doc.y = y + headerHeight;
        };

        const drawTableRow = (values) => {
            const y = doc.y;
            let x = left;

            columns.forEach((column, index) => {
                doc
                    .rect(x, y, column.width, rowHeight)
                    .strokeColor('#CBD5E1')
                    .lineWidth(0.5)
                    .stroke();

                doc
                    .font('Helvetica')
                    .fontSize(8)
                    .fillColor('#0F172A')
                    .text(
                        String(values[index] ?? '-'),
                        x + 5,
                        y + 10,
                        {
                            width: column.width - 10,
                            lineBreak: false,
                            ellipsis: true,
                            align: index === 0 ? 'center' : 'left'
                        }
                    );

                x += column.width;
            });

            doc.y = y + rowHeight;
        };

        // Header tabel
        drawTableHeader();

        // Isi tabel
        if (participants.length === 0) {
            drawTableRow([
                '-',
                '-',
                'Belum ada peserta terdaftar.',
                '-',
                '-'
            ]);
        } else {
            participants.forEach((participant, index) => {

                // Tambah halaman jika tabel melewati batas halaman
                if (doc.y + rowHeight > bottom) {
                    doc.addPage();
                    doc.y = 40;
                    drawTableHeader();
                }

                drawTableRow([
                    index + 1,
                    participant.nomor_induk,
                    participant.nama,
                    participant.email,
                    participant.waktu_terdaftar
                ]);
            });
        }

        doc.moveDown(1);

        // Waktu pembuatan laporan
        if (doc.y + 20 > bottom) {
            doc.addPage();
        }

        doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor('#64748B')
            .text(
                `Dicetak pada: ${new Date().toLocaleString('id-ID', {
                    timeZone: 'Asia/Jakarta'
                })}`,
                { align: 'right' }
            );

        doc.end();

    } catch (error) {
        console.error('Export Peserta Shift PDF Error:', error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: 'Gagal membuat laporan PDF.'
            });
        }
    }
};


// GET - Export jadwal dan bukti pendaftaran mahasiswa ke PDF
export const exportJadwalPraktikumPdf = async (req, res) => {
    try {
        const idUser = Number(req.user?.id_user);

        if (!Number.isSafeInteger(idUser) || idUser <= 0) {
            return res.status(401).json({
                success: false,
                message: 'Identitas mahasiswa tidak valid.'
            });
        }

        // Ambil tepat satu periode aktif
        const [activePeriods] = await db.execute(`
            SELECT
                id_periode,
                tahun_ajaran,
                semester
            FROM periode_pendaftaran
            WHERE is_aktif = 1
        `);

        if (activePeriods.length !== 1) {
            return res.status(409).json({
                success: false,
                message: activePeriods.length === 0
                    ? 'Belum ada periode akademik aktif.'
                    : 'Terdapat lebih dari satu periode aktif.'
            });
        }

        const activePeriod = activePeriods[0];

        // Ambil KRS mahasiswa berdasarkan token login dan periode aktif
        const [krsRows] = await db.execute(`
            SELECT
                id_krs,
                status,
                catatan_verifikasi
            FROM krs_semester
            WHERE id_user = ?
              AND id_periode = ?
            LIMIT 1
        `, [idUser, activePeriod.id_periode]);

        const krs = krsRows[0] || null;
        let registeredShifts = [];

        // Ambil shift yang sudah didaftarkan mahasiswa
        if (krs) {
            const [shiftRows] = await db.execute(`
                SELECT
                    p.id_pendaftaran,
                    s.id_shift,
                    mp.kode_mp,
                    mp.nama_mp,
                    s.hari,
                    DATE_FORMAT(s.jam_mulai, '%H:%i') AS jam_mulai,
                    DATE_FORMAT(s.jam_selesai, '%H:%i') AS jam_selesai,
                    r.nama_ruang
                FROM krs_praktikum kp
                JOIN pendaftaran_shift p
                    ON p.id_krs_praktikum = kp.id_krs_praktikum
                JOIN shift_praktikum s
                    ON s.id_shift = p.id_shift
                JOIN mata_praktikum mp
                    ON mp.id_mp = kp.id_mp
                JOIN ruang_lab r
                    ON r.id_ruang = s.id_ruang
                WHERE kp.id_krs = ?
                  AND s.id_periode = ?
                ORDER BY
                    FIELD(
                        s.hari,
                        'Senin',
                        'Selasa',
                        'Rabu',
                        'Kamis',
                        'Jumat',
                        'Sabtu'
                    ),
                    s.jam_mulai
            `, [krs.id_krs, activePeriod.id_periode]);

            registeredShifts = shiftRows;
        }

        // Siapkan nama file
        const safeNim = String(req.user.nomor_induk || idUser)
            .replace(/[^a-zA-Z0-9_-]/g, '_');

        const filename =
            `bukti_pendaftaran_${safeNim}.pdf`;

        // Buat dokumen PDF
        const doc = new PDFDocument({
            size: 'A4',
            margins: {
                top: 45,
                bottom: 45,
                left: 48,
                right: 48
            },
            info: {
                Title: 'Jadwal Praktikum dan Bukti Pendaftaran',
                Author: 'JadwalPrak'
            }
        });

        doc.on('error', (error) => {
            console.error('PDF Jadwal Mahasiswa Error:', error);

            if (!res.headersSent) {
                res.status(500).json({
                    success: false,
                    message: 'Gagal membuat PDF jadwal praktikum.'
                });
            } else if (!res.destroyed) {
                res.destroy(error);
            }
        });

        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader(
            'Content-Disposition',
            `attachment; filename="${filename}"`
        );
        res.setHeader('Cache-Control', 'no-store');

        doc.pipe(res);

        const pageWidth = doc.page.width;
        const contentWidth = pageWidth - 96;

        // Judul dokumen
        doc
            .font('Helvetica-Bold')
            .fontSize(15)
            .fillColor('#0E4D53')
            .text('KARTU BUKTI PENDAFTARAN', {
                align: 'center'
            });

        doc.moveDown(0.5);

        doc
            .font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#0F172A')
            .text(
                `Semester ${activePeriod.semester} ${activePeriod.tahun_ajaran}`,
                { align: 'center' }
            );

        doc.moveDown(1.5);

        // Informasi mahasiswa
        const identityY = doc.y;

        doc
            .roundedRect(48, identityY, contentWidth, 75, 8)
            .fillAndStroke('#F8FAFC', '#E2E8F0');

        doc
            .font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#0F172A')
            .text(
                req.user.nama || '-',
                62,
                identityY + 13,
                { width: contentWidth - 28 }
            );

        doc
            .font('Helvetica')
            .fontSize(9)
            .fillColor('#64748B')
            .text(
                `NIM: ${req.user.nomor_induk || '-'}`,
                62,
                identityY + 34
            )
            .text(
                `Email: ${req.user.email || '-'}`,
                62,
                identityY + 49,
                { width: contentWidth - 28 }
            );

        doc.y = identityY + 95;

        // Status KRS
        const statusLabels = {
            terverifikasi: 'Terverifikasi',
            menunggu_verifikasi: 'Menunggu Verifikasi',
            ditolak: 'Ditolak'
        };

        doc
            .font('Helvetica-Bold')
            .fontSize(10)
            .fillColor('#0F172A')
            .text('Status KRS');

        doc.moveDown(0.4);

        doc
            .font('Helvetica')
            .fontSize(10)
            .fillColor('#334155')
            .text(
                krs
                    ? (statusLabels[krs.status] || krs.status)
                    : 'Belum mengisi KRS pada periode aktif.'
            );

        doc.moveDown(1.5);

        // Daftar praktikum
        doc
            .font('Helvetica-Bold')
            .fontSize(11)
            .fillColor('#0E4D53')
            .text('PRAKTIKUM TERDAFTAR');

        doc.moveDown(0.8);

        if (registeredShifts.length === 0) {
            doc
                .font('Helvetica')
                .fontSize(10)
                .fillColor('#64748B')
                .text('Belum ada shift praktikum yang terdaftar.');
        } else {
            registeredShifts.forEach((item) => {
                const cardHeight = 62;
                const bottomLimit = doc.page.height - 65;

                // Tambah halaman jika ruang tidak mencukupi
                if (doc.y + cardHeight > bottomLimit) {
                    doc.addPage();
                    doc.y = 45;
                }

                const cardY = doc.y;

                doc
                    .roundedRect(
                        48,
                        cardY,
                        contentWidth,
                        cardHeight,
                        7
                    )
                    .fillAndStroke('#F8FAFC', '#E2E8F0');

                doc
                    .font('Helvetica-Bold')
                    .fontSize(10)
                    .fillColor('#0E4D53')
                    .text(
                        `${item.kode_mp} - ${item.nama_mp}`,
                        60,
                        cardY + 12,
                        { width: contentWidth - 24 }
                    );

                doc
                    .font('Helvetica')
                    .fontSize(9)
                    .fillColor('#334155')
                    .text(
                        `Shift ${item.id_shift} - ${item.hari}, ${item.jam_mulai}-${item.jam_selesai} WIB`,
                        60,
                        cardY + 31,
                        { width: contentWidth - 24 }
                    );

                doc
                    .font('Helvetica')
                    .fontSize(9)
                    .fillColor('#64748B')
                    .text(
                        item.nama_ruang || '-',
                        60,
                        cardY + 45,
                        { width: contentWidth - 24 }
                    );

                doc.y = cardY + cardHeight + 10;
            });
        }

        // Informasi cetak
        const footerY = doc.y + 15;

        if (footerY > doc.page.height - 55) {
            doc.addPage();
        }

        doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor('#94A3B8')
            .text(
                `Dicetak pada: ${new Date().toLocaleString('id-ID', {
                    timeZone: 'Asia/Jakarta'
                })}`,
                48,
                doc.y + 15,
                {
                    width: contentWidth,
                    align: 'right'
                }
            );

        doc.end();

    } catch (error) {
        console.error('Export Jadwal Praktikum PDF Error:', error);

        if (!res.headersSent) {
            return res.status(500).json({
                success: false,
                message: 'Gagal membuat PDF jadwal praktikum.'
            });
        }
    }
};


