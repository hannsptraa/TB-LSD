-- =====================================================================
-- sample_data.sql - JadwalPrak: Data Sampel Relasional & Query Verifikasi
-- Tahap 3: Database Design & Data Architecture (Magang LSD 2026 - Lot 3)
-- Kelompok : Naufal, Fazila, Reyhan
-- Prasyarat: Jalankan schema.sql terlebih dahulu sebelum file ini.
-- Cakupan  :
--   Bagian A: INSERT 12 tabel (8, 2, 3, 3, 8, 6, 9, 11, 6, 3, 6, 9 baris)
--   Bagian B: Query verifikasi fungsional & konsistensi (B1 s.d. B7)
--   Bagian C: Skenario uji constraint negatif (dikomentari untuk demo asistensi)
--   Bagian D: Pola transaksi atomik SELECT ... FOR UPDATE (anti kuota minus)
-- =====================================================================

USE jadwalprak;

-- =====================================================================
-- BAGIAN A: SAMPLE RECORDS LINTAS 12 TABEL
-- =====================================================================

-- 1. users (8 baris: 1 koordinator/admin, 1 kepala_lab, 6 mahasiswa)
-- Catatan: password_hash memakai contoh hash bcrypt standar Laravel ('password123')
INSERT INTO users (id_user, nomor_induk, nama, email, password_hash, role, status_aktif, created_at) VALUES
(1, '2211521001', 'Rizky Pratama',           'koordinator@jadwalprak.ac.id', '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'koordinator', 1, '2026-12-01 08:00:00'),
(2, '1985041201', 'Dr. Hendra Wijaya, M.Kom','kalab@jadwalprak.ac.id',       '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'kepala_lab',  1, '2026-12-01 08:05:00'),
(3, '2411521001', 'Aulia Rahma',             'aulia.rahma@example.com',      '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mahasiswa',   1, '2026-12-05 09:00:00'),
(4, '2411521002', 'Budi Santoso',            'budi.santoso@example.com',     '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mahasiswa',   1, '2026-12-05 09:05:00'),
(5, '2411521003', 'Citra Lestari',           'citra.lestari@example.com',    '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mahasiswa',   1, '2026-12-05 09:10:00'),
(6, '2411521004', 'Dedi Kurniawan',          'dedi.kurniawan@example.com',   '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mahasiswa',   1, '2026-12-05 09:15:00'),
(7, '2411521005', 'Eka Putri',               'eka.putri@example.com',        '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mahasiswa',   1, '2026-12-05 09:20:00'),
(8, '2411521006', 'Fajar Nugroho',           'fajar.nugroho@example.com',    '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'mahasiswa',   1, '2026-12-05 09:25:00');

-- 2. periode_pendaftaran (2 baris: 1 semester arsip, 1 semester aktif berjalan)
INSERT INTO periode_pendaftaran (id_periode, tahun_ajaran, semester, tanggal_buka, tanggal_tutup, mode_override, is_aktif, created_at) VALUES
(1, '2025/2026', 'Genap',  '2026-02-02 08:00:00', '2026-02-09 23:59:59', 'otomatis', 0, '2026-01-25 10:00:00'),
(2, '2026/2027', 'Ganjil', '2026-12-07 08:00:00', '2026-12-14 23:59:59', 'otomatis', 1, '2026-12-06 10:00:00');

-- 3. mata_praktikum (3 baris)
INSERT INTO mata_praktikum (id_mp, kode_mp, nama_mp) VALUES
(1, 'PBD',  'Praktikum Basis Data'),
(2, 'PWEB', 'Praktikum Pemrograman Web'),
(3, 'PJAR', 'Praktikum Jaringan Komputer');

-- 4. ruang_lab (3 baris)
INSERT INTO ruang_lab (id_ruang, nama_ruang, kapasitas_kursi) VALUES
(1, 'Lab Komputer 1', 30),
(2, 'Lab Komputer 2', 24),
(3, 'Lab Jaringan',   20);

-- 5. shift_praktikum (8 baris pada periode aktif id_periode = 2)
-- Shift 3 dibuat kuota kecil (2) agar skenario kuota Penuh (2/2) langsung teruji!
INSERT INTO shift_praktikum (id_shift, id_periode, id_mp, id_ruang, hari, jam_mulai, jam_selesai, kuota, created_at) VALUES
(1, 2, 1, 1, 'Senin',  '08:00:00', '10:00:00', 3, '2026-12-06 13:00:00'),
(2, 2, 1, 1, 'Selasa', '13:00:00', '15:00:00', 3, '2026-12-06 13:05:00'),
(3, 2, 1, 1, 'Kamis',  '08:00:00', '10:00:00', 2, '2026-12-06 13:10:00'),
(4, 2, 2, 2, 'Selasa', '08:00:00', '10:00:00', 3, '2026-12-06 13:15:00'),
(5, 2, 2, 2, 'Rabu',   '08:00:00', '10:00:00', 3, '2026-12-06 13:20:00'),
(6, 2, 2, 2, 'Jumat',  '13:30:00', '15:30:00', 3, '2026-12-06 13:25:00'),
(7, 2, 3, 3, 'Rabu',   '13:00:00', '15:00:00', 3, '2026-12-06 13:30:00'),
(8, 2, 3, 3, 'Kamis',  '13:00:00', '15:00:00', 3, '2026-12-06 13:35:00');

-- 6. krs_semester (6 baris: 4 terverifikasi, 1 menunggu_verifikasi, 1 ditolak + catatan)
INSERT INTO krs_semester (id_krs, id_user, id_periode, status, catatan_verifikasi, created_at, updated_at) VALUES
(1, 3, 2, 'terverifikasi',       NULL, '2026-12-07 08:15:00', '2026-12-07 09:00:00'),
(2, 4, 2, 'terverifikasi',       NULL, '2026-12-07 08:20:00', '2026-12-07 09:05:00'),
(3, 5, 2, 'terverifikasi',       NULL, '2026-12-07 08:25:00', '2026-12-07 09:10:00'),
(4, 6, 2, 'terverifikasi',       NULL, '2026-12-07 08:30:00', '2026-12-07 09:15:00'),
(5, 7, 2, 'menunggu_verifikasi', NULL, '2026-12-08 10:00:00', '2026-12-08 10:00:00'),
(6, 8, 2, 'ditolak',             'Mata praktikum PJAR belum sesuai daftar kelas akademik, mohon perbaiki KRS.', '2026-12-07 08:40:00', '2026-12-07 09:25:00');

-- 7. krs_praktikum (9 baris: tiap KRS memiliki minimal 1 mata praktikum)
INSERT INTO krs_praktikum (id_krs_praktikum, id_krs, id_mp) VALUES
(1, 1, 1), -- Aulia: PBD (sudah daftar Shift 2)
(2, 1, 2), -- Aulia: PWEB (sudah daftar Shift 5)
(3, 2, 1), -- Budi: PBD (sudah daftar Shift 3)
(4, 2, 3), -- Budi: PJAR (sudah daftar Shift 7)
(5, 3, 1), -- Citra: PBD (awalnya Shift 2 -> tukar disetujui ke Shift 1)
(6, 4, 1), -- Dedi: PBD (sudah daftar Shift 3 -> membuat Shift 3 Penuh 2/2)
(7, 4, 2), -- Dedi: PWEB (BELUM daftar -> bahan uji rekomendasi B4 & reminder FR-15!)
(8, 5, 2), -- Eka: PWEB (KRS masih menunggu_verifikasi)
(9, 6, 3); -- Fajar: PJAR (KRS ditolak)

-- 8. jadwal_kuliah_krs (11 baris: jadwal kuliah reguler untuk penyaringan bentrok 14.AD)
INSERT INTO jadwal_kuliah_krs (id_jadwal, id_krs, nama_mata_kuliah, hari, jam_mulai, jam_selesai) VALUES
-- Aulia (3 kuliah: Senin pagi, Selasa pagi, Rabu siang -> bebas di Selasa siang Shift 2 & Rabu pagi Shift 5)
(1,  1, 'Sistem Operasi',                 'Senin',  '08:00:00', '09:40:00'),
(2,  1, 'Statistika Probabilitas',        'Selasa', '09:00:00', '10:40:00'),
(3,  1, 'Etika Profesi TI',               'Rabu',   '13:00:00', '14:40:00'),
-- Budi (2 kuliah: Senin siang, Jumat pagi)
(4,  2, 'Analisis & Perancangan Sistem',  'Senin',  '13:00:00', '15:30:00'),
(5,  2, 'Kecerdasan Buatan',              'Jumat',  '08:00:00', '10:30:00'),
-- Citra (2 kuliah: Rabu pagi, Kamis pagi)
(6,  3, 'Rekayasa Perangkat Lunak',       'Rabu',   '08:00:00', '10:30:00'),
(7,  3, 'Manajemen Proyek TI',            'Kamis',  '08:00:00', '09:40:00'),
-- Dedi (2 kuliah: Rabu 08:30-10:10 BENTROK dengan Shift 5 PWEB Rabu 08:00-10:00!)
(8,  4, 'Pemrograman Berorientasi Objek', 'Rabu',   '08:30:00', '10:10:00'),
(9,  4, 'Matematika Diskrit',             'Senin',  '13:00:00', '14:40:00'),
-- Eka (1 kuliah)
(10, 5, 'Sistem Operasi',                 'Senin',  '08:00:00', '09:40:00'),
-- Fajar (1 kuliah)
(11, 6, 'Arsitektur Komputer',            'Selasa', '10:00:00', '11:40:00');

-- 9. pendaftaran_shift (6 baris aktif; semuanya berasal dari KRS terverifikasi & bebas bentrok)
INSERT INTO pendaftaran_shift (id_pendaftaran, id_krs_praktikum, id_shift, created_at, updated_at) VALUES
(1, 1, 2, '2026-12-07 09:30:00', '2026-12-07 09:30:00'), -- Aulia -> PBD Shift 2 (Selasa 13:00-15:00)
(2, 2, 5, '2026-12-07 09:32:00', '2026-12-07 09:32:00'), -- Aulia -> PWEB Shift 5 (Rabu 08:00-10:00)
(3, 3, 3, '2026-12-07 09:40:00', '2026-12-07 09:40:00'), -- Budi  -> PBD Shift 3 (Kamis 08:00-10:00) [1/2]
(4, 4, 7, '2026-12-07 09:42:00', '2026-12-07 09:42:00'), -- Budi  -> PJAR Shift 7 (Rabu 13:00-15:00)
(5, 5, 1, '2026-12-07 09:50:00', '2026-12-07 14:20:00'), -- Citra -> PBD sekarang di Shift 1 (hasil tukar dari Shift 2!)
(6, 6, 3, '2026-12-07 10:00:00', '2026-12-07 10:00:00'); -- Dedi  -> PBD Shift 3 (Kamis 08:00-10:00) [2/2 = PENUH!]

-- 10. pengajuan_tukar_shift (3 baris: mewakili status menunggu, disetujui, dan ditolak)
INSERT INTO pengajuan_tukar_shift (id_pengajuan, id_pendaftaran, id_shift_asal, id_shift_tujuan, alasan, status, catatan_keputusan, created_at, updated_at) VALUES
(1, 2, 5, 6, 'Ada jadwal kuliah pengganti tambahan pada Rabu pagi',       'menunggu',  NULL, '2026-12-08 11:00:00', '2026-12-08 11:00:00'),
(2, 5, 2, 1, 'Jadwal bimbingan akademik rutin dipindah ke Selasa siang',  'disetujui', 'Disetujui, kuota Shift 1 masih tersedia dan bebas bentrok KRS.', '2026-12-07 13:00:00', '2026-12-07 14:20:00'),
(3, 4, 7, 8, 'Ingin satu jadwal shift bersama teman satu kos',            'ditolak',   'Ditolak, pertukaran shift hanya untuk alasan akademik atau perubahan jadwal resmi.', '2026-12-07 15:00:00', '2026-12-07 16:10:00');

-- 11. notifikasi (6 baris: masing-masing tepat 1 referensi FK terisi)
INSERT INTO notifikasi (id_notifikasi, id_user, id_krs, id_pendaftaran, id_pengajuan, pesan, status_baca, created_at) VALUES
(1, 3, 1,    NULL, NULL, 'KRS semester Ganjil 2026/2027 Anda telah Terverifikasi. Silakan pilih rekomendasi shift.', 'sudah_dibaca', '2026-12-07 09:00:05'),
(2, 6, 4,    NULL, NULL, 'KRS semester Ganjil 2026/2027 Anda telah Terverifikasi. Silakan pilih rekomendasi shift.', 'sudah_dibaca', '2026-12-07 09:15:05'),
(3, 8, 6,    NULL, NULL, 'KRS Anda Ditolak: Mata praktikum PJAR belum sesuai daftar kelas akademik, mohon perbaiki.', 'belum_dibaca', '2026-12-07 09:25:05'),
(4, 3, NULL, 1,    NULL, 'Pendaftaran Praktikum Basis Data pada Shift Selasa 13:00-15:00 berhasil tercatat.',        'sudah_dibaca', '2026-12-07 09:30:05'),
(5, 5, NULL, NULL, 2,    'Pengajuan tukar shift PBD ke Senin 08:00-10:00 telah Disetujui oleh Koordinator Asisten.', 'belum_dibaca', '2026-12-07 14:20:05'),
(6, 4, NULL, NULL, 3,    'Pengajuan tukar shift PJAR Ditolak: pertukaran hanya untuk alasan akademik resmi.',        'belum_dibaca', '2026-12-07 16:10:05');

-- 12. audit_logs (9 baris: rekam jejak waktu & pelaku sesuai NFR-06)
INSERT INTO audit_logs (id_log, id_user, aksi, entitas, id_entitas, keterangan, created_at) VALUES
(1, 1, 'ATUR_PERIODE',        'periode_pendaftaran',   2, 'Mengaktifkan periode Ganjil 2026/2027 (mode otomatis)',               '2026-12-06 10:00:00'),
(2, 1, 'VERIFIKASI_KRS',      'krs_semester',          1, 'Menetapkan status KRS Aulia Rahma menjadi terverifikasi',             '2026-12-07 09:00:00'),
(3, 1, 'VERIFIKASI_KRS',      'krs_semester',          2, 'Menetapkan status KRS Budi Santoso menjadi terverifikasi',            '2026-12-07 09:05:00'),
(4, 1, 'VERIFIKASI_KRS',      'krs_semester',          3, 'Menetapkan status KRS Citra Lestari menjadi terverifikasi',           '2026-12-07 09:10:00'),
(5, 1, 'VERIFIKASI_KRS',      'krs_semester',          4, 'Menetapkan status KRS Dedi Kurniawan menjadi terverifikasi',          '2026-12-07 09:15:00'),
(6, 1, 'TOLAK_KRS',           'krs_semester',          6, 'Menolak KRS Fajar Nugroho disertai catatan revisi',                   '2026-12-07 09:25:00'),
(7, 3, 'DAFTAR_SHIFT',        'pendaftaran_shift',     1, 'Mahasiswa Aulia Rahma mendaftar PBD pada id_shift=2',                 '2026-12-07 09:30:00'),
(8, 1, 'SETUJUI_TUKAR_SHIFT', 'pengajuan_tukar_shift', 2, 'Menyetujui tukar shift Citra Lestari dari id_shift=2 ke id_shift=1',  '2026-12-07 14:20:00'),
(9, 1, 'TOLAK_TUKAR_SHIFT',   'pengajuan_tukar_shift', 3, 'Menolak tukar shift Budi Santoso disertai catatan alasan penolakan',  '2026-12-07 16:10:00');


-- =====================================================================
-- BAGIAN B: QUERY VERIFIKASI FUNGSIONAL & KONSISTENSI DATA
-- =====================================================================

-- B1. Rekap Pemerataan & Sisa Kuota Real-Time (FR-03, FR-09, 03.AD, 09.AD)
-- Hasil diharapkan: id_shift = 3 berstatus 'Penuh' (terisi 2 dari kuota 2, sisa_kuota = 0)
SELECT v.id_shift, mp.kode_mp, mp.nama_mp, r.nama_ruang, v.hari, v.jam_mulai, v.jam_selesai,
       v.kuota, v.terisi, v.sisa_kuota, v.status_shift
FROM v_kuota_shift v
JOIN mata_praktikum mp ON mp.id_mp = v.id_mp
JOIN ruang_lab r ON r.id_ruang = v.id_ruang
WHERE v.id_periode = 2
ORDER BY mp.id_mp, v.id_shift;

-- B2. Daftar Peserta Final per Shift untuk Kepala Laboratorium (FR-08, 08.AD)
-- Hasil diharapkan: 6 baris peserta terdaftar aktif
SELECT s.id_shift, mp.kode_mp, s.hari, s.jam_mulai, s.jam_selesai, r.nama_ruang,
       u.nomor_induk AS nim, u.nama AS nama_praktikan, p.created_at AS waktu_daftar
FROM pendaftaran_shift p
JOIN krs_praktikum kp ON kp.id_krs_praktikum = p.id_krs_praktikum
JOIN krs_semester ks ON ks.id_krs = kp.id_krs
JOIN users u ON u.id_user = ks.id_user
JOIN shift_praktikum s ON s.id_shift = p.id_shift
JOIN mata_praktikum mp ON mp.id_mp = s.id_mp
JOIN ruang_lab r ON r.id_ruang = s.id_ruang
WHERE s.id_periode = 2
ORDER BY s.id_shift, u.nomor_induk;

-- B4. Rekomendasi Jadwal Shift Anti-Bentrok untuk Dedi Kurniawan (id_user = 6) (FR-14, 14.AD, BR-09)
-- Hasil diharapkan: Shift 4 dan Shift 6 (Shift 5 Rabu 08:00-10:00 otomatis tersaring karena bentrok kuliah Rabu 08:30-10:10!)
SELECT v.id_shift, mp.kode_mp, mp.nama_mp, r.nama_ruang, v.hari, v.jam_mulai, v.jam_selesai, v.sisa_kuota
FROM krs_semester ks
JOIN krs_praktikum kp ON kp.id_krs = ks.id_krs
LEFT JOIN pendaftaran_shift ps_sudah ON ps_sudah.id_krs_praktikum = kp.id_krs_praktikum
JOIN v_kuota_shift v ON v.id_periode = ks.id_periode AND v.id_mp = kp.id_mp
JOIN mata_praktikum mp ON mp.id_mp = v.id_mp
JOIN ruang_lab r ON r.id_ruang = v.id_ruang
WHERE ks.id_user = 6
  AND ks.id_periode = 2
  AND ks.status = 'terverifikasi'
  AND ps_sudah.id_pendaftaran IS NULL
  AND v.sisa_kuota > 0
  -- Filter anti-bentrok jadwal kuliah di KRS
  AND NOT EXISTS (
      SELECT 1 FROM jadwal_kuliah_krs jk
      WHERE jk.id_krs = ks.id_krs
        AND jk.hari = v.hari
        AND v.jam_mulai < jk.jam_selesai
        AND v.jam_selesai > jk.jam_mulai
  )
  -- Filter anti-bentrok dengan shift praktikum lain yang sudah diambil mahasiswa
  AND NOT EXISTS (
      SELECT 1 FROM pendaftaran_shift ps2
      JOIN krs_praktikum kp2 ON kp2.id_krs_praktikum = ps2.id_krs_praktikum
      JOIN shift_praktikum s2 ON s2.id_shift = ps2.id_shift
      WHERE kp2.id_krs = ks.id_krs
        AND s2.hari = v.hari
        AND v.jam_mulai < s2.jam_selesai
        AND v.jam_selesai > s2.jam_mulai
  )
ORDER BY v.id_shift;

-- B5. Daftar Mahasiswa yang Menerima Reminder Tenggat Pendaftaran (FR-15, 15.AD, BR-11)
-- Hasil diharapkan: Dedi (belum pilih shift PWEB), Eka (KRS menunggu), Fajar (KRS ditolak), atau mhs yang belum isi KRS
SELECT u.id_user, u.nomor_induk, u.nama, COALESCE(ks.status, 'belum_isi_krs') AS status_krs,
       COUNT(kp.id_krs_praktikum) AS jml_praktikum_krs,
       COUNT(ps.id_pendaftaran) AS jml_shift_terdaftar
FROM users u
LEFT JOIN krs_semester ks ON ks.id_user = u.id_user AND ks.id_periode = 2
LEFT JOIN krs_praktikum kp ON kp.id_krs = ks.id_krs
LEFT JOIN pendaftaran_shift ps ON ps.id_krs_praktikum = kp.id_krs_praktikum
WHERE u.role = 'mahasiswa' AND u.status_aktif = 1
GROUP BY u.id_user, u.nomor_induk, u.nama, ks.status
HAVING COALESCE(ks.status, 'belum_isi_krs') <> 'terverifikasi'
    OR COUNT(ps.id_pendaftaran) < COUNT(kp.id_krs_praktikum);

-- B7. Pemeriksaan Konsistensi Integritas Lintas Tabel (seluruhnya wajib menghasilkan 0 baris!)
-- B7a. Cek apakah ada shift yang melebihi kuota (sisa_kuota < 0)
SELECT * FROM v_kuota_shift WHERE sisa_kuota < 0;

-- B7b. Cek apakah ada pendaftaran shift dari KRS yang belum terverifikasi
SELECT p.* FROM pendaftaran_shift p
JOIN krs_praktikum kp ON kp.id_krs_praktikum = p.id_krs_praktikum
JOIN krs_semester ks ON ks.id_krs = kp.id_krs
WHERE ks.status <> 'terverifikasi';

-- B7c. Cek apakah ada ketidakcocokan mata praktikum antara krs_praktikum dan shift_praktikum
SELECT p.* FROM pendaftaran_shift p
JOIN krs_praktikum kp ON kp.id_krs_praktikum = p.id_krs_praktikum
JOIN shift_praktikum s ON s.id_shift = p.id_shift
WHERE kp.id_mp <> s.id_mp;

-- B7d. Cek apakah ada pendaftaran aktif yang bentrok dengan jadwal kuliah KRS
SELECT p.id_pendaftaran, u.nama, s.hari, s.jam_mulai, s.jam_selesai, jk.nama_mata_kuliah
FROM pendaftaran_shift p
JOIN krs_praktikum kp ON kp.id_krs_praktikum = p.id_krs_praktikum
JOIN krs_semester ks ON ks.id_krs = kp.id_krs
JOIN users u ON u.id_user = ks.id_user
JOIN shift_praktikum s ON s.id_shift = p.id_shift
JOIN jadwal_kuliah_krs jk ON jk.id_krs = ks.id_krs
WHERE jk.hari = s.hari AND s.jam_mulai < jk.jam_selesai AND s.jam_selesai > jk.jam_mulai;


-- =====================================================================
-- BAGIAN D: POLA TRANSAKSI ATOMIK PENCEGAH KUOTA MINUS (NFR-02, 04.AD)
-- Pedoman query yang dipanggil di Controller Laravel (DB::transaction)
-- =====================================================================
/*
START TRANSACTION;
    -- 1. Kunci baris shift induk agar transaksi paralel lain menunggu
    SELECT kuota INTO @kuota_maks
    FROM shift_praktikum
    WHERE id_shift = 4
    FOR UPDATE;

    -- 2. Hitung jumlah pendaftar aktif setelah baris shift terkunci
    SELECT COUNT(*) INTO @terisi_saat_ini
    FROM pendaftaran_shift
    WHERE id_shift = 4;

    -- 3. Hanya INSERT jika @terisi_saat_ini < @kuota_maks (dan UNIQUE id_krs_praktikum mencegah double-booking)
    -- INSERT INTO pendaftaran_shift (id_krs_praktikum, id_shift) VALUES (7, 4);
COMMIT;
*/
