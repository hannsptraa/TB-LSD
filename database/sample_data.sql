-- JadwalPrak - sample_data.sql (data uji relasional lintas 12 tabel)
-- Jalankan SETELAH schema.sql. Semua akun berpassword: Password123 (hash bcrypt)
USE jadwalprak;

-- ---------- users: 1 koordinator, 1 kepala lab, 6 mahasiswa ----------
INSERT INTO users (id_user, nomor_induk, nama, email, password_hash, role, status_aktif) VALUES
(1, '198705122015041001', 'Rizky Pratama, S.Kom.',     'rizky.pratama@lab.example.ac.id', '$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'koordinator', 1),
(2, '197803152005011002', 'Dr. Hendra Wijaya, M.T.',   'hendra.wijaya@lab.example.ac.id', '$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'kepala_lab',  1),
(3, '2311522001', 'Aulia Rahma',        'aulia.rahma@student.example.ac.id',  '$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'mahasiswa', 1),
(4, '2311522002', 'Dimas Pratama',      'dimas.pratama@student.example.ac.id','$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'mahasiswa', 1),
(5, '2311522003', 'Citra Lestari',      NULL,                                 '$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'mahasiswa', 1),
(6, '2311522004', 'Fajar Nugroho',      'fajar.nugroho@student.example.ac.id','$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'mahasiswa', 1),
(7, '2311522005', 'Putri Ayu Wulandari',NULL,                                 '$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'mahasiswa', 1),
(8, '2311522006', 'Reza Maulana',       'reza.maulana@student.example.ac.id', '$2b$10$VYG2FeHSSuHH5WdUlM9A7uTPgizsDPh27A1a/fhHN5/OFvLFharVq', 'mahasiswa', 1);

-- ---------- periode: 2026/2027 Ganjil (aktif) dan 2025/2026 Genap (arsip) ----------
INSERT INTO periode_pendaftaran (id_periode, tahun_ajaran, semester, tanggal_buka, tanggal_tutup, mode_override, is_aktif) VALUES
(1, '2026/2027', 'Ganjil', '2026-12-08 08:00:00', '2026-12-20 23:59:00', 'otomatis', 1),
(2, '2025/2026', 'Genap',  '2026-02-02 08:00:00', '2026-02-14 23:59:00', 'otomatis', 0);

-- ---------- data master ----------
INSERT INTO mata_praktikum (id_mp, kode_mp, nama_mp) VALUES
(1, 'BD01',  'Praktikum Basis Data'),
(2, 'PW02',  'Praktikum Pemrograman Web'),
(3, 'JK03',  'Praktikum Jaringan Komputer'),
(4, 'AL04',  'Praktikum Algoritma dan Pemrograman'),
(5, 'RPL05', 'Praktikum Rekayasa Perangkat Lunak');

INSERT INTO ruang_lab (id_ruang, nama_ruang, kapasitas_kursi) VALUES
(1, 'Lab Komputer 1', 30),
(2, 'Lab Komputer 2', 25),
(3, 'Lab Jaringan',   20);

INSERT INTO shift_praktikum (id_shift, id_periode, id_mp, id_ruang, hari, jam_mulai, jam_selesai, kuota) VALUES
(1,  1, 1, 1, 'Senin',  '08:00', '10:00', 2),   -- sengaja kuota kecil: akan penuh
(2,  1, 1, 1, 'Senin',  '10:00', '12:00', 30),
(3,  1, 1, 2, 'Rabu',   '13:00', '15:00', 25),
(4,  1, 2, 2, 'Selasa', '08:00', '10:00', 25),
(5,  1, 2, 2, 'Selasa', '13:00', '15:00', 25),
(6,  1, 2, 1, 'Kamis',  '10:00', '12:00', 30),
(7,  1, 3, 3, 'Rabu',   '08:00', '10:00', 20),
(8,  1, 3, 3, 'Kamis',  '13:00', '15:00', 20),
(9,  1, 4, 1, 'Jumat',  '08:00', '10:00', 30),
(10, 1, 4, 1, 'Jumat',  '13:00', '15:00', 30),
(11, 1, 5, 2, 'Kamis',  '08:00', '10:00', 25),
(12, 2, 1, 1, 'Selasa', '08:00', '10:00', 30),  -- periode arsip
(13, 2, 2, 2, 'Rabu',   '08:00', '10:00', 25);

-- ---------- KRS semester ----------
-- 1 Aulia: terverifikasi | 2 Dimas: terverifikasi | 3 Citra: terverifikasi | 4 Fajar: terverifikasi
-- 5 Putri: menunggu verifikasi | 6 Reza: ditolak | 7 Aulia semester lalu: terverifikasi
INSERT INTO krs_semester (id_krs, id_user, id_periode, status, catatan_verifikasi, created_at, updated_at) VALUES
(1, 3, 1, 'terverifikasi',      NULL, '2026-12-08 09:10:00', '2026-12-08 13:00:00'),
(2, 4, 1, 'terverifikasi',      NULL, '2026-12-08 09:30:00', '2026-12-08 13:05:00'),
(3, 5, 1, 'terverifikasi',      NULL, '2026-12-08 10:00:00', '2026-12-08 13:10:00'),
(4, 6, 1, 'terverifikasi',      NULL, '2026-12-08 10:20:00', '2026-12-08 13:15:00'),
(5, 7, 1, 'menunggu_verifikasi',NULL, '2026-12-11 08:45:00', '2026-12-11 08:45:00'),
(6, 8, 1, 'ditolak', 'Jadwal kuliah belum lengkap, mohon lengkapi lalu ajukan ulang.', '2026-12-10 14:00:00', '2026-12-11 09:00:00'),
(7, 3, 2, 'terverifikasi',      NULL, '2026-02-02 09:00:00', '2026-02-02 15:00:00');

INSERT INTO krs_praktikum (id_krs_praktikum, id_krs, id_mp) VALUES
(1, 1, 1), (2, 1, 2),
(3, 2, 1), (4, 2, 3),
(5, 3, 1), (6, 3, 4),
(7, 4, 2), (8, 4, 5),
(9, 5, 3), (10, 5, 4),
(11, 6, 2),
(12, 7, 1);

INSERT INTO jadwal_kuliah_krs (id_krs, nama_mata_kuliah, hari, jam_mulai, jam_selesai) VALUES
(1, 'Aljabar Linear',         'Senin',  '08:00', '09:40'),
(1, 'Sistem Operasi',         'Selasa', '10:20', '12:00'),
(1, 'Statistika',             'Rabu',   '08:00', '10:30'),
(1, 'Matematika Diskrit',     'Kamis',  '13:00', '15:30'),
(2, 'Matematika Diskrit',     'Senin',  '10:20', '12:00'),
(2, 'Sistem Operasi',         'Selasa', '08:00', '09:40'),
(2, 'Pancasila',              'Rabu',   '10:30', '12:10'),
(2, 'Interaksi Manusia dan Komputer', 'Kamis', '08:00', '10:30'),
(3, 'Sistem Operasi',         'Selasa', '10:20', '12:00'),
(3, 'Statistika',             'Rabu',   '08:00', '10:30'),
(3, 'Matematika Diskrit',     'Kamis',  '13:00', '15:30'),
(4, 'Aljabar Linear',         'Senin',  '08:00', '10:30'),
(4, 'Struktur Data',          'Selasa', '08:00', '09:40'),
(4, 'Jaringan Komputer',      'Kamis',  '13:00', '15:30'),
(5, 'Aljabar Linear',         'Senin',  '08:00', '09:40'),
(5, 'Statistika',             'Rabu',   '13:00', '15:30'),
(5, 'Pancasila',              'Jumat',  '10:20', '12:00'),
(6, 'Sistem Operasi',         'Selasa', '08:00', '09:40'),
(7, 'Pemrograman Dasar',      'Selasa', '10:20', '12:00');

-- ---------- pendaftaran shift (shift 1 penuh: Dimas + Citra) ----------
INSERT INTO pendaftaran_shift (id_pendaftaran, id_krs_praktikum, id_shift, created_at, updated_at) VALUES
(1, 1,  2,  '2026-12-09 08:05:00', '2026-12-09 08:05:00'),
(2, 2,  4,  '2026-12-09 08:07:00', '2026-12-09 08:07:00'),
(3, 3,  1,  '2026-12-09 08:01:00', '2026-12-09 08:01:00'),
(4, 4,  7,  '2026-12-09 08:03:00', '2026-12-09 08:03:00'),
(5, 5,  1,  '2026-12-09 08:02:00', '2026-12-09 08:02:00'),
(6, 6,  9,  '2026-12-09 08:04:00', '2026-12-09 08:04:00'),
(7, 7,  5,  '2026-12-09 09:15:00', '2026-12-09 09:15:00'),
(8, 8,  11, '2026-12-09 09:16:00', '2026-12-09 09:16:00'),
(9, 12, 12, '2026-02-03 08:10:00', '2026-02-03 08:10:00');

-- ---------- pengajuan tukar shift ----------
-- dibuat dulu dengan status menunggu (shift tujuan harus beda dari shift pendaftaran saat ini)
INSERT INTO pengajuan_tukar_shift (id_pengajuan, id_pendaftaran, id_shift, alasan, status, created_at, updated_at) VALUES
(1, 5, 3, 'Shift Senin pagi bentrok dengan kegiatan organisasi.',          'menunggu', '2026-12-11 10:00:00', '2026-12-11 10:00:00'),
(2, 7, 6, 'Ada jadwal asistensi skripsi kakak tingkat pada Selasa siang.', 'menunggu', '2026-12-10 11:00:00', '2026-12-10 11:00:00'),
(3, 1, 3, 'Ingin satu kelas dengan teman sekelompok.',                      'menunggu', '2026-12-10 15:00:00', '2026-12-10 15:00:00');

-- keputusan Koordinator: pengajuan 2 disetujui (pendaftaran dipindah), pengajuan 3 ditolak
UPDATE pendaftaran_shift SET id_shift = 6, updated_at = '2026-12-10 13:00:00' WHERE id_pendaftaran = 7;
UPDATE pengajuan_tukar_shift SET status = 'disetujui', catatan_keputusan = 'Disetujui, kuota shift tujuan masih tersedia.', updated_at = '2026-12-10 13:00:00' WHERE id_pengajuan = 2;
UPDATE pengajuan_tukar_shift SET status = 'ditolak', catatan_keputusan = 'Alasan tidak dapat diterima, mohon tetap di shift semula.', updated_at = '2026-12-11 09:30:00' WHERE id_pengajuan = 3;

-- ---------- notifikasi (tepat satu sumber per baris) ----------
INSERT INTO notifikasi (id_user, id_krs, id_pendaftaran, id_pengajuan, pesan, status_baca, created_at) VALUES
(3, 1,    NULL, NULL, 'KRS semester Anda telah terverifikasi.',                               'sudah_dibaca', '2026-12-08 13:00:00'),
(4, 2,    NULL, NULL, 'KRS semester Anda telah terverifikasi.',                               'sudah_dibaca', '2026-12-08 13:05:00'),
(5, 3,    NULL, NULL, 'KRS semester Anda telah terverifikasi.',                               'sudah_dibaca', '2026-12-08 13:10:00'),
(6, 4,    NULL, NULL, 'KRS semester Anda telah terverifikasi.',                               'sudah_dibaca', '2026-12-08 13:15:00'),
(8, 6,    NULL, NULL, 'KRS Anda ditolak: jadwal kuliah belum lengkap.',                       'belum_dibaca', '2026-12-11 09:00:00'),
(3, NULL, 1,    NULL, 'Pendaftaran Praktikum Basis Data (Senin 10:00) berhasil.',             'sudah_dibaca', '2026-12-09 08:05:00'),
(4, NULL, 3,    NULL, 'Pendaftaran Praktikum Basis Data (Senin 08:00) berhasil.',             'sudah_dibaca', '2026-12-09 08:01:00'),
(6, NULL, NULL, 2,    'Pengajuan tukar shift Anda disetujui.',                                'belum_dibaca', '2026-12-10 13:00:00'),
(3, NULL, NULL, 3,    'Pengajuan tukar shift Anda ditolak.',                                  'belum_dibaca', '2026-12-11 09:30:00');

-- ---------- audit log ----------
INSERT INTO audit_logs (id_user, aksi, entitas, id_entitas, keterangan, created_at) VALUES
(1, 'buat_periode',         'periode_pendaftaran',   1, 'Periode 2026/2027 Ganjil dibuka 08-12-2026 sampai 20-12-2026', '2026-12-01 09:00:00'),
(1, 'verifikasi_krs',       'krs_semester',          1, 'Status menjadi terverifikasi',                                  '2026-12-08 13:00:00'),
(1, 'verifikasi_krs',       'krs_semester',          2, 'Status menjadi terverifikasi',                                  '2026-12-08 13:05:00'),
(1, 'verifikasi_krs',       'krs_semester',          3, 'Status menjadi terverifikasi',                                  '2026-12-08 13:10:00'),
(1, 'verifikasi_krs',       'krs_semester',          4, 'Status menjadi terverifikasi',                                  '2026-12-08 13:15:00'),
(1, 'tolak_krs',            'krs_semester',          6, 'Jadwal kuliah belum lengkap',                                   '2026-12-11 09:00:00'),
(3, 'daftar_shift',         'pendaftaran_shift',     1, 'Mendaftar shift id 2',                                          '2026-12-09 08:05:00'),
(4, 'daftar_shift',         'pendaftaran_shift',     3, 'Mendaftar shift id 1',                                          '2026-12-09 08:01:00'),
(5, 'daftar_shift',         'pendaftaran_shift',     5, 'Mendaftar shift id 1',                                          '2026-12-09 08:02:00'),
(6, 'daftar_shift',         'pendaftaran_shift',     7, 'Mendaftar shift id 5',                                          '2026-12-09 09:15:00'),
(6, 'ajukan_tukar_shift',   'pengajuan_tukar_shift', 2, 'Shift asal id 5, tujuan id 6',                                  '2026-12-10 11:00:00'),
(1, 'setujui_tukar_shift',  'pengajuan_tukar_shift', 2, 'Shift asal id 5 diganti ke shift tujuan id 6',                  '2026-12-10 13:00:00'),
(3, 'ajukan_tukar_shift',   'pengajuan_tukar_shift', 3, 'Shift asal id 2, tujuan id 3',                                  '2026-12-10 15:00:00'),
(1, 'tolak_tukar_shift',    'pengajuan_tukar_shift', 3, 'Alasan tidak dapat diterima',                                   '2026-12-11 09:30:00'),
(5, 'ajukan_tukar_shift',   'pengajuan_tukar_shift', 1, 'Shift asal id 1, tujuan id 3',                                  '2026-12-11 10:00:00');
