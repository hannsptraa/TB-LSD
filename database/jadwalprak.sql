-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 13, 2026 at 05:53 AM
-- Server version: 8.0.30
-- PHP Version: 8.1.10

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `jadwalprak`
--

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id_log` int UNSIGNED NOT NULL,
  `id_user` int UNSIGNED DEFAULT NULL,
  `aksi` varchar(50) NOT NULL,
  `entitas` enum('periode_pendaftaran','krs_semester','pendaftaran_shift','pengajuan_tukar_shift') NOT NULL,
  `id_entitas` int UNSIGNED NOT NULL,
  `keterangan` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `audit_logs`
--

INSERT INTO `audit_logs` (`id_log`, `id_user`, `aksi`, `entitas`, `id_entitas`, `keterangan`, `created_at`) VALUES
(1, 1, 'buat_periode', 'periode_pendaftaran', 1, 'Periode 2026/2027 Ganjil dibuka 08-12-2026 sampai 20-12-2026', '2026-12-01 09:00:00'),
(2, 1, 'verifikasi_krs', 'krs_semester', 1, 'Status menjadi terverifikasi', '2026-12-08 13:00:00'),
(3, 1, 'verifikasi_krs', 'krs_semester', 2, 'Status menjadi terverifikasi', '2026-12-08 13:05:00'),
(4, 1, 'verifikasi_krs', 'krs_semester', 3, 'Status menjadi terverifikasi', '2026-12-08 13:10:00'),
(5, 1, 'verifikasi_krs', 'krs_semester', 4, 'Status menjadi terverifikasi', '2026-12-08 13:15:00'),
(6, 1, 'tolak_krs', 'krs_semester', 6, 'Jadwal kuliah belum lengkap', '2026-12-11 09:00:00'),
(7, 3, 'daftar_shift', 'pendaftaran_shift', 1, 'Mendaftar shift id 2', '2026-12-09 08:05:00'),
(8, NULL, 'daftar_shift', 'pendaftaran_shift', 3, 'Mendaftar shift id 1', '2026-12-09 08:01:00'),
(9, NULL, 'daftar_shift', 'pendaftaran_shift', 5, 'Mendaftar shift id 1', '2026-12-09 08:02:00'),
(10, NULL, 'daftar_shift', 'pendaftaran_shift', 7, 'Mendaftar shift id 5', '2026-12-09 09:15:00'),
(11, NULL, 'ajukan_tukar_shift', 'pengajuan_tukar_shift', 2, 'Shift asal id 5, tujuan id 6', '2026-12-10 11:00:00'),
(12, 1, 'setujui_tukar_shift', 'pengajuan_tukar_shift', 2, 'Shift asal id 5 diganti ke shift tujuan id 6', '2026-12-10 13:00:00'),
(13, 3, 'ajukan_tukar_shift', 'pengajuan_tukar_shift', 3, 'Shift asal id 2, tujuan id 3', '2026-12-10 15:00:00'),
(14, 1, 'tolak_tukar_shift', 'pengajuan_tukar_shift', 3, 'Alasan tidak dapat diterima', '2026-12-11 09:30:00'),
(15, NULL, 'ajukan_tukar_shift', 'pengajuan_tukar_shift', 1, 'Shift asal id 1, tujuan id 3', '2026-12-11 10:00:00'),
(16, NULL, 'perbarui_krs', 'krs_semester', 5, 'KRS dikirim untuk periode 2024/2025 Ganjil.', '2026-12-12 21:41:22'),
(17, NULL, 'perbarui_krs', 'krs_semester', 5, 'KRS dikirim untuk periode 2024/2025 Ganjil.', '2026-12-12 21:41:25'),
(18, NULL, 'perbarui_krs', 'krs_semester', 5, 'KRS dikirim untuk periode 2024/2025 Ganjil.', '2026-12-12 22:17:32'),
(19, 1, 'verifikasi_krs', 'krs_semester', 5, 'Status menjadi terverifikasi.', '2026-12-12 22:18:16'),
(20, NULL, 'kirim_krs', 'krs_semester', 8, 'KRS dikirim untuk periode 2024/2025 Ganjil.', '2026-12-12 23:35:03'),
(21, 1, 'verifikasi_krs', 'krs_semester', 8, 'Status menjadi terverifikasi.', '2026-12-12 23:35:28'),
(22, NULL, 'daftar_shift', 'pendaftaran_shift', 10, 'Mahasiswa mendaftar praktikum test pada Shift 14.', '2026-12-12 23:36:31'),
(23, NULL, 'AJUKAN_TUKAR_SHIFT', 'pengajuan_tukar_shift', 4, 'Mengajukan pertukaran Shift 14 ke Shift 15.', '2026-12-12 23:38:00'),
(24, 1, 'SETUJUI_TUKAR_SHIFT', 'pengajuan_tukar_shift', 4, 'Menyetujui pertukaran Shift 14 ke Shift 15.', '2026-12-12 23:38:23'),
(25, NULL, 'AJUKAN_TUKAR_SHIFT', 'pengajuan_tukar_shift', 5, 'Mengajukan pertukaran Shift 15 ke Shift 17.', '2026-12-13 01:32:55'),
(26, 1, 'TOLAK_TUKAR_SHIFT', 'pengajuan_tukar_shift', 5, 'Menolak pertukaran Shift 15 ke Shift 17.', '2026-12-13 01:33:17'),
(27, 3, 'AJUKAN_TUKAR_SHIFT', 'pengajuan_tukar_shift', 6, 'Mengajukan pertukaran Shift 4 ke Shift 19.', '2026-12-13 10:18:29'),
(28, 1, 'SETUJUI_TUKAR_SHIFT', 'pengajuan_tukar_shift', 6, 'Menyetujui pertukaran Shift 4 ke Shift 19.', '2026-12-13 10:18:42'),
(29, NULL, 'AJUKAN_TUKAR_SHIFT', 'pengajuan_tukar_shift', 7, 'Mengajukan pertukaran Shift 15 ke Shift 20.', '2026-12-13 10:31:50'),
(30, 1, 'SETUJUI_TUKAR_SHIFT', 'pengajuan_tukar_shift', 7, 'Menyetujui pertukaran Shift 15 ke Shift 20.', '2026-12-13 10:32:12'),
(31, 12, 'kirim_krs', 'krs_semester', 9, 'KRS dikirim untuk periode 2026/2027 Ganjil.', '2026-12-13 12:38:16'),
(32, 1, 'verifikasi_krs', 'krs_semester', 9, 'Status menjadi terverifikasi.', '2026-12-13 12:38:24'),
(33, 12, 'daftar_shift', 'pendaftaran_shift', 11, 'Mahasiswa mendaftar Praktikum Basis Data pada Shift 21.', '2026-12-13 12:39:20'),
(34, 12, 'AJUKAN_TUKAR_SHIFT', 'pengajuan_tukar_shift', 8, 'Mengajukan pertukaran Shift 21 ke Shift 22.', '2026-12-13 12:39:42'),
(35, 1, 'SETUJUI_TUKAR_SHIFT', 'pengajuan_tukar_shift', 8, 'Menyetujui pertukaran Shift 21 ke Shift 22.', '2026-12-13 12:39:47');

-- --------------------------------------------------------

--
-- Table structure for table `jadwal_kuliah_krs`
--

CREATE TABLE `jadwal_kuliah_krs` (
  `id_jadwal` int UNSIGNED NOT NULL,
  `id_krs` int UNSIGNED NOT NULL,
  `nama_mata_kuliah` varchar(100) NOT NULL,
  `hari` enum('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu') NOT NULL,
  `jam_mulai` time NOT NULL,
  `jam_selesai` time NOT NULL
) ;

--
-- Dumping data for table `jadwal_kuliah_krs`
--

INSERT INTO `jadwal_kuliah_krs` (`id_jadwal`, `id_krs`, `nama_mata_kuliah`, `hari`, `jam_mulai`, `jam_selesai`) VALUES
(33, 9, 'Manajemen Proses Bisnis', 'Senin', '07:30:00', '10:10:00'),
(34, 9, 'Analisis Perancangan Sistem Informasi', 'Senin', '10:20:00', '12:10:00'),
(35, 9, 'Pemograman Berbasis Objek', 'Senin', '13:30:00', '16:00:00'),
(36, 9, 'Big Data', 'Selasa', '13:30:00', '16:00:00'),
(37, 9, 'Perancangan Strategis Teknologi Informasi', 'Rabu', '13:30:00', '16:00:00'),
(38, 9, 'Rekayasa Perangkat Lunak', 'Kamis', '07:30:00', '09:00:00'),
(39, 9, 'Basis Data', 'Kamis', '13:30:00', '16:00:00');

-- --------------------------------------------------------

--
-- Table structure for table `krs_praktikum`
--

CREATE TABLE `krs_praktikum` (
  `id_krs_praktikum` int UNSIGNED NOT NULL,
  `id_krs` int UNSIGNED NOT NULL,
  `id_mp` int UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `krs_praktikum`
--

INSERT INTO `krs_praktikum` (`id_krs_praktikum`, `id_krs`, `id_mp`) VALUES
(20, 9, 7);

-- --------------------------------------------------------

--
-- Table structure for table `krs_semester`
--

CREATE TABLE `krs_semester` (
  `id_krs` int UNSIGNED NOT NULL,
  `id_user` int UNSIGNED NOT NULL,
  `id_periode` int UNSIGNED NOT NULL,
  `status` enum('menunggu_verifikasi','terverifikasi','ditolak') NOT NULL DEFAULT 'menunggu_verifikasi',
  `catatan_verifikasi` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `krs_semester`
--

INSERT INTO `krs_semester` (`id_krs`, `id_user`, `id_periode`, `status`, `catatan_verifikasi`, `created_at`, `updated_at`) VALUES
(9, 12, 3, 'terverifikasi', 'mantap', '2026-12-13 12:38:15', '2026-12-13 12:38:24');

-- --------------------------------------------------------

--
-- Table structure for table `mata_praktikum`
--

CREATE TABLE `mata_praktikum` (
  `id_mp` int UNSIGNED NOT NULL,
  `kode_mp` varchar(10) NOT NULL,
  `nama_mp` varchar(100) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `mata_praktikum`
--

INSERT INTO `mata_praktikum` (`id_mp`, `kode_mp`, `nama_mp`) VALUES
(7, 'PBD01', 'Praktikum Basis Data'),
(8, 'PBD02', 'Praktikum Basis Data');

-- --------------------------------------------------------

--
-- Table structure for table `notifikasi`
--

CREATE TABLE `notifikasi` (
  `id_notifikasi` int UNSIGNED NOT NULL,
  `id_user` int UNSIGNED NOT NULL,
  `id_krs` int UNSIGNED DEFAULT NULL,
  `id_pendaftaran` int UNSIGNED DEFAULT NULL,
  `id_pengajuan` int UNSIGNED DEFAULT NULL,
  `pesan` varchar(255) NOT NULL,
  `status_baca` enum('belum_dibaca','sudah_dibaca') NOT NULL DEFAULT 'belum_dibaca',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `notifikasi`
--

INSERT INTO `notifikasi` (`id_notifikasi`, `id_user`, `id_krs`, `id_pendaftaran`, `id_pengajuan`, `pesan`, `status_baca`, `created_at`) VALUES
(17, 12, 9, NULL, NULL, 'KRS semester Anda telah terverifikasi.', 'belum_dibaca', '2026-12-13 12:38:24'),
(18, 12, NULL, 11, NULL, 'Pendaftaran shift 21 untuk Praktikum Basis Data berhasil disimpan.', 'belum_dibaca', '2026-12-13 12:39:20'),
(19, 12, NULL, NULL, 8, 'Pengajuan tukar shift Anda telah disetujui. Shift baru Anda adalah Shift 22.', 'belum_dibaca', '2026-12-13 12:39:47');

--
-- Triggers `notifikasi`
--
DELIMITER $$
CREATE TRIGGER `trg_notifikasi_bi` BEFORE INSERT ON `notifikasi` FOR EACH ROW BEGIN
  IF (NEW.id_krs IS NOT NULL) + (NEW.id_pendaftaran IS NOT NULL) + (NEW.id_pengajuan IS NOT NULL) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Notifikasi harus punya tepat satu sumber';
  END IF;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_notifikasi_bu` BEFORE UPDATE ON `notifikasi` FOR EACH ROW BEGIN
  IF (NEW.id_krs IS NOT NULL) + (NEW.id_pendaftaran IS NOT NULL) + (NEW.id_pengajuan IS NOT NULL) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Notifikasi harus punya tepat satu sumber';
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `pendaftaran_shift`
--

CREATE TABLE `pendaftaran_shift` (
  `id_pendaftaran` int UNSIGNED NOT NULL,
  `id_krs_praktikum` int UNSIGNED NOT NULL,
  `id_shift` int UNSIGNED NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `pendaftaran_shift`
--

INSERT INTO `pendaftaran_shift` (`id_pendaftaran`, `id_krs_praktikum`, `id_shift`, `created_at`, `updated_at`) VALUES
(11, 20, 22, '2026-12-13 12:39:20', '2026-12-13 12:39:47');

-- --------------------------------------------------------

--
-- Table structure for table `pengajuan_tukar_shift`
--

CREATE TABLE `pengajuan_tukar_shift` (
  `id_pengajuan` int UNSIGNED NOT NULL,
  `id_pendaftaran` int UNSIGNED NOT NULL,
  `id_shift_asal` int UNSIGNED NOT NULL,
  `id_shift` int UNSIGNED NOT NULL,
  `alasan` varchar(255) NOT NULL,
  `status` enum('menunggu','disetujui','ditolak') NOT NULL DEFAULT 'menunggu',
  `catatan_keputusan` varchar(255) DEFAULT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `pengajuan_tukar_shift`
--

INSERT INTO `pengajuan_tukar_shift` (`id_pengajuan`, `id_pendaftaran`, `id_shift_asal`, `id_shift`, `alasan`, `status`, `catatan_keputusan`, `created_at`, `updated_at`) VALUES
(8, 11, 21, 22, 'Mau sabtu', 'disetujui', 'Disetujui Koordinator Asisten.', '2026-12-13 12:39:42', '2026-12-13 12:39:47');

--
-- Triggers `pengajuan_tukar_shift`
--
DELIMITER $$
CREATE TRIGGER `trg_tukar_shift_bi` BEFORE INSERT ON `pengajuan_tukar_shift` FOR EACH ROW BEGIN
  IF NEW.id_shift = (SELECT id_shift FROM pendaftaran_shift WHERE id_pendaftaran = NEW.id_pendaftaran) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Shift tujuan harus berbeda dari shift asal';
  END IF;
END
$$
DELIMITER ;
DELIMITER $$
CREATE TRIGGER `trg_tukar_shift_bu` BEFORE UPDATE ON `pengajuan_tukar_shift` FOR EACH ROW BEGIN
  IF (NEW.id_shift <> OLD.id_shift OR NEW.id_pendaftaran <> OLD.id_pendaftaran) AND NEW.id_shift = (SELECT id_shift FROM pendaftaran_shift WHERE id_pendaftaran = NEW.id_pendaftaran) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Shift tujuan harus berbeda dari shift asal';
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `periode_pendaftaran`
--

CREATE TABLE `periode_pendaftaran` (
  `id_periode` int UNSIGNED NOT NULL,
  `tahun_ajaran` varchar(9) NOT NULL,
  `semester` enum('Ganjil','Genap') NOT NULL,
  `tanggal_buka` datetime NOT NULL,
  `tanggal_tutup` datetime NOT NULL,
  `mode_override` enum('otomatis','buka_manual','tutup_manual') NOT NULL DEFAULT 'otomatis',
  `is_aktif` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `periode_pendaftaran`
--

INSERT INTO `periode_pendaftaran` (`id_periode`, `tahun_ajaran`, `semester`, `tanggal_buka`, `tanggal_tutup`, `mode_override`, `is_aktif`, `created_at`, `updated_at`) VALUES
(3, '2026/2027', 'Ganjil', '2026-12-14 08:00:00', '2026-12-21 23:59:00', 'buka_manual', 1, '2026-12-13 12:24:53', '2026-12-13 12:34:16');

-- --------------------------------------------------------

--
-- Table structure for table `ruang_lab`
--

CREATE TABLE `ruang_lab` (
  `id_ruang` int UNSIGNED NOT NULL,
  `nama_ruang` varchar(50) NOT NULL,
  `kapasitas_kursi` smallint UNSIGNED NOT NULL
) ;

--
-- Dumping data for table `ruang_lab`
--

INSERT INTO `ruang_lab` (`id_ruang`, `nama_ruang`, `kapasitas_kursi`) VALUES
(6, 'Lab Kom 1', 20),
(7, 'Lab Kom 2', 25);

-- --------------------------------------------------------

--
-- Table structure for table `shift_praktikum`
--

CREATE TABLE `shift_praktikum` (
  `id_shift` int UNSIGNED NOT NULL,
  `id_periode` int UNSIGNED NOT NULL,
  `id_mp` int UNSIGNED NOT NULL,
  `id_ruang` int UNSIGNED NOT NULL,
  `hari` enum('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu') NOT NULL,
  `jam_mulai` time NOT NULL,
  `jam_selesai` time NOT NULL,
  `kuota` smallint UNSIGNED NOT NULL,
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP
) ;

--
-- Dumping data for table `shift_praktikum`
--

INSERT INTO `shift_praktikum` (`id_shift`, `id_periode`, `id_mp`, `id_ruang`, `hari`, `jam_mulai`, `jam_selesai`, `kuota`, `created_at`) VALUES
(21, 3, 7, 6, 'Jumat', '08:00:00', '10:00:00', 2, '2026-12-13 12:39:11'),
(22, 3, 7, 6, 'Sabtu', '08:00:00', '10:00:00', 10, '2026-12-13 12:39:32'),
(23, 3, 8, 7, 'Senin', '08:00:00', '10:00:00', 10, '2026-12-13 12:42:06');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id_user` int UNSIGNED NOT NULL,
  `nomor_induk` varchar(20) NOT NULL,
  `nama` varchar(100) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `password_hash` varchar(255) NOT NULL,
  `role` enum('mahasiswa','koordinator','kepala_lab') NOT NULL DEFAULT 'mahasiswa',
  `status_aktif` tinyint(1) NOT NULL DEFAULT '1',
  `created_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id_user`, `nomor_induk`, `nama`, `email`, `password_hash`, `role`, `status_aktif`, `created_at`, `updated_at`) VALUES
(1, '2511523001', 'Reyhan Ramadhan Saputra', 'reyhan@lab.example.ad.id', '$2b$10$XZAJ0WDhZdJeUWc..UvAoOl9apPgQySNVsCVc8cAkbpUlNLZ5FQyO', 'koordinator', 1, '2026-12-12 14:27:47', '2026-12-13 12:04:58'),
(2, '2411523009', 'Naufal Arif', 'naufal@lab.example.ac.id', '$2b$10$UcOw1Ne2/w9KQfZQJzbUguk0zokaJ5UkkuAR4ii8WG.us/ljibozu', 'kepala_lab', 1, '2026-12-12 14:27:47', '2026-12-13 12:19:16'),
(3, '2411523012', 'Fazila Hasana', 'fazila@lab.example.ac.id', '$2b$10$0279yOnP21s3vhZ/NTQm0.j/MzGcSpGGLKM4ZZ6Y2mQBWRfK235v.', 'koordinator', 1, '2026-12-12 14:27:47', '2026-12-13 11:55:02'),
(12, '2511521001', 'Abdul', NULL, '$2b$10$IYSHSmyz4QNX5HJXSZj4C.aI8zQgtIO6ALndMc7i.vc985HEMD3X2', 'mahasiswa', 1, '2026-12-13 12:20:14', '2026-12-13 12:20:14');

-- --------------------------------------------------------

--
-- Stand-in structure for view `v_kuota_shift`
-- (See below for the actual view)
--
CREATE TABLE `v_kuota_shift` (
`hari` enum('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu')
,`id_mp` int unsigned
,`id_periode` int unsigned
,`id_ruang` int unsigned
,`id_shift` int unsigned
,`jam_mulai` time
,`jam_selesai` time
,`kuota` smallint unsigned
,`sisa_kuota` bigint unsigned
,`status_shift` varchar(8)
,`terisi` bigint
);

--
-- Indexes for dumped tables
--

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id_log`),
  ADD KEY `idx_audit_entitas` (`entitas`,`id_entitas`),
  ADD KEY `fk_audit_id_user` (`id_user`);

--
-- Indexes for table `jadwal_kuliah_krs`
--
ALTER TABLE `jadwal_kuliah_krs`
  ADD PRIMARY KEY (`id_jadwal`),
  ADD UNIQUE KEY `uq_jadwal` (`id_krs`,`hari`,`jam_mulai`);

--
-- Indexes for table `krs_praktikum`
--
ALTER TABLE `krs_praktikum`
  ADD PRIMARY KEY (`id_krs_praktikum`),
  ADD UNIQUE KEY `uq_krs_mp` (`id_krs`,`id_mp`),
  ADD KEY `fk_krsp_id_mp` (`id_mp`);

--
-- Indexes for table `krs_semester`
--
ALTER TABLE `krs_semester`
  ADD PRIMARY KEY (`id_krs`),
  ADD UNIQUE KEY `uq_krs` (`id_user`,`id_periode`),
  ADD KEY `fk_krs_id_periode` (`id_periode`);

--
-- Indexes for table `mata_praktikum`
--
ALTER TABLE `mata_praktikum`
  ADD PRIMARY KEY (`id_mp`),
  ADD UNIQUE KEY `kode_mp` (`kode_mp`);

--
-- Indexes for table `notifikasi`
--
ALTER TABLE `notifikasi`
  ADD PRIMARY KEY (`id_notifikasi`),
  ADD KEY `fk_notif_id_user` (`id_user`),
  ADD KEY `fk_notif_id_krs` (`id_krs`),
  ADD KEY `fk_notif_id_pendaftaran` (`id_pendaftaran`),
  ADD KEY `fk_notif_id_pengajuan` (`id_pengajuan`);

--
-- Indexes for table `pendaftaran_shift`
--
ALTER TABLE `pendaftaran_shift`
  ADD PRIMARY KEY (`id_pendaftaran`),
  ADD UNIQUE KEY `uq_pendaftaran_shift_id_krs_praktikum` (`id_krs_praktikum`),
  ADD KEY `fk_daftar_id_shift` (`id_shift`);

--
-- Indexes for table `pengajuan_tukar_shift`
--
ALTER TABLE `pengajuan_tukar_shift`
  ADD PRIMARY KEY (`id_pengajuan`),
  ADD KEY `fk_tukar_id_pendaftaran` (`id_pendaftaran`),
  ADD KEY `fk_tukar_id_shift` (`id_shift`),
  ADD KEY `fk_tukar_id_shift_asal` (`id_shift_asal`);

--
-- Indexes for table `periode_pendaftaran`
--
ALTER TABLE `periode_pendaftaran`
  ADD PRIMARY KEY (`id_periode`),
  ADD UNIQUE KEY `uq_periode` (`tahun_ajaran`,`semester`);

--
-- Indexes for table `ruang_lab`
--
ALTER TABLE `ruang_lab`
  ADD PRIMARY KEY (`id_ruang`),
  ADD UNIQUE KEY `nama_ruang` (`nama_ruang`);

--
-- Indexes for table `shift_praktikum`
--
ALTER TABLE `shift_praktikum`
  ADD PRIMARY KEY (`id_shift`),
  ADD UNIQUE KEY `uq_shift_ruang_waktu` (`id_periode`,`id_ruang`,`hari`,`jam_mulai`),
  ADD KEY `fk_shift_id_mp` (`id_mp`),
  ADD KEY `fk_shift_id_ruang` (`id_ruang`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id_user`),
  ADD UNIQUE KEY `nomor_induk` (`nomor_induk`),
  ADD UNIQUE KEY `email` (`email`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `audit_logs`
--
ALTER TABLE `audit_logs`
  MODIFY `id_log` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=36;

--
-- AUTO_INCREMENT for table `jadwal_kuliah_krs`
--
ALTER TABLE `jadwal_kuliah_krs`
  MODIFY `id_jadwal` int UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `krs_praktikum`
--
ALTER TABLE `krs_praktikum`
  MODIFY `id_krs_praktikum` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=21;

--
-- AUTO_INCREMENT for table `krs_semester`
--
ALTER TABLE `krs_semester`
  MODIFY `id_krs` int UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `mata_praktikum`
--
ALTER TABLE `mata_praktikum`
  MODIFY `id_mp` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=9;

--
-- AUTO_INCREMENT for table `notifikasi`
--
ALTER TABLE `notifikasi`
  MODIFY `id_notifikasi` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=20;

--
-- AUTO_INCREMENT for table `pendaftaran_shift`
--
ALTER TABLE `pendaftaran_shift`
  MODIFY `id_pendaftaran` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=12;

--
-- AUTO_INCREMENT for table `pengajuan_tukar_shift`
--
ALTER TABLE `pengajuan_tukar_shift`
  MODIFY `id_pengajuan` int UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `periode_pendaftaran`
--
ALTER TABLE `periode_pendaftaran`
  MODIFY `id_periode` int UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `ruang_lab`
--
ALTER TABLE `ruang_lab`
  MODIFY `id_ruang` int UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `shift_praktikum`
--
ALTER TABLE `shift_praktikum`
  MODIFY `id_shift` int UNSIGNED NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id_user` int UNSIGNED NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=13;

-- --------------------------------------------------------

--
-- Structure for view `v_kuota_shift`
--
DROP TABLE IF EXISTS `v_kuota_shift`;

CREATE ALGORITHM=UNDEFINED DEFINER=`root`@`localhost` SQL SECURITY DEFINER VIEW `v_kuota_shift`  AS SELECT `s`.`id_shift` AS `id_shift`, `s`.`id_periode` AS `id_periode`, `s`.`id_mp` AS `id_mp`, `s`.`id_ruang` AS `id_ruang`, `s`.`hari` AS `hari`, `s`.`jam_mulai` AS `jam_mulai`, `s`.`jam_selesai` AS `jam_selesai`, `s`.`kuota` AS `kuota`, count(`p`.`id_pendaftaran`) AS `terisi`, (`s`.`kuota` - count(`p`.`id_pendaftaran`)) AS `sisa_kuota`, if((`s`.`kuota` > count(`p`.`id_pendaftaran`)),'Tersedia','Penuh') AS `status_shift` FROM (`shift_praktikum` `s` left join `pendaftaran_shift` `p` on((`p`.`id_shift` = `s`.`id_shift`))) GROUP BY `s`.`id_shift`, `s`.`id_periode`, `s`.`id_mp`, `s`.`id_ruang`, `s`.`hari`, `s`.`jam_mulai`, `s`.`jam_selesai`, `s`.`kuota` ;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_id_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE SET NULL;

--
-- Constraints for table `jadwal_kuliah_krs`
--
ALTER TABLE `jadwal_kuliah_krs`
  ADD CONSTRAINT `fk_jadwal_id_krs` FOREIGN KEY (`id_krs`) REFERENCES `krs_semester` (`id_krs`) ON DELETE CASCADE;

--
-- Constraints for table `krs_praktikum`
--
ALTER TABLE `krs_praktikum`
  ADD CONSTRAINT `fk_krsp_id_krs` FOREIGN KEY (`id_krs`) REFERENCES `krs_semester` (`id_krs`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_krsp_id_mp` FOREIGN KEY (`id_mp`) REFERENCES `mata_praktikum` (`id_mp`) ON DELETE RESTRICT;

--
-- Constraints for table `krs_semester`
--
ALTER TABLE `krs_semester`
  ADD CONSTRAINT `fk_krs_id_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_pendaftaran` (`id_periode`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_krs_id_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE RESTRICT;

--
-- Constraints for table `notifikasi`
--
ALTER TABLE `notifikasi`
  ADD CONSTRAINT `fk_notif_id_krs` FOREIGN KEY (`id_krs`) REFERENCES `krs_semester` (`id_krs`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_notif_id_pendaftaran` FOREIGN KEY (`id_pendaftaran`) REFERENCES `pendaftaran_shift` (`id_pendaftaran`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_notif_id_pengajuan` FOREIGN KEY (`id_pengajuan`) REFERENCES `pengajuan_tukar_shift` (`id_pengajuan`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_notif_id_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE;

--
-- Constraints for table `pendaftaran_shift`
--
ALTER TABLE `pendaftaran_shift`
  ADD CONSTRAINT `fk_daftar_id_krs_praktikum` FOREIGN KEY (`id_krs_praktikum`) REFERENCES `krs_praktikum` (`id_krs_praktikum`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_daftar_id_shift` FOREIGN KEY (`id_shift`) REFERENCES `shift_praktikum` (`id_shift`) ON DELETE RESTRICT;

--
-- Constraints for table `pengajuan_tukar_shift`
--
ALTER TABLE `pengajuan_tukar_shift`
  ADD CONSTRAINT `fk_tukar_id_pendaftaran` FOREIGN KEY (`id_pendaftaran`) REFERENCES `pendaftaran_shift` (`id_pendaftaran`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_tukar_id_shift` FOREIGN KEY (`id_shift`) REFERENCES `shift_praktikum` (`id_shift`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_tukar_id_shift_asal` FOREIGN KEY (`id_shift_asal`) REFERENCES `shift_praktikum` (`id_shift`) ON DELETE RESTRICT;

--
-- Constraints for table `shift_praktikum`
--
ALTER TABLE `shift_praktikum`
  ADD CONSTRAINT `fk_shift_id_mp` FOREIGN KEY (`id_mp`) REFERENCES `mata_praktikum` (`id_mp`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_shift_id_periode` FOREIGN KEY (`id_periode`) REFERENCES `periode_pendaftaran` (`id_periode`) ON DELETE RESTRICT,
  ADD CONSTRAINT `fk_shift_id_ruang` FOREIGN KEY (`id_ruang`) REFERENCES `ruang_lab` (`id_ruang`) ON DELETE RESTRICT;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
