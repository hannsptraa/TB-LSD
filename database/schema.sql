-- JadwalPrak - schema.sql (sesuai ERD_LSD.drawio dan Laporan Tahap 3)
-- 12 tabel, 1 view, 7 CHECK, 4 trigger. Tanpa data dummy.
-- Drop dulu database "jadwalprak" yang lama sebelum import.
CREATE DATABASE IF NOT EXISTS jadwalprak CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jadwalprak;

CREATE TABLE users (
  id_user INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nomor_induk VARCHAR(20) NOT NULL UNIQUE,
  nama VARCHAR(100) NOT NULL,
  email VARCHAR(100) NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('mahasiswa','koordinator','kepala_lab') NOT NULL DEFAULT 'mahasiswa',
  status_aktif TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE periode_pendaftaran (
  id_periode INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  tahun_ajaran VARCHAR(9) NOT NULL,
  semester ENUM('Ganjil','Genap') NOT NULL,
  tanggal_buka DATETIME NOT NULL,
  tanggal_tutup DATETIME NOT NULL,
  mode_override ENUM('otomatis','buka_manual','tutup_manual') NOT NULL DEFAULT 'otomatis',
  is_aktif TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_periode (tahun_ajaran, semester),
  CONSTRAINT chk_periode_waktu CHECK (tanggal_tutup > tanggal_buka)
) ENGINE=InnoDB;

CREATE TABLE mata_praktikum (
  id_mp INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  kode_mp VARCHAR(10) NOT NULL UNIQUE,
  nama_mp VARCHAR(100) NOT NULL
) ENGINE=InnoDB;

CREATE TABLE ruang_lab (
  id_ruang INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nama_ruang VARCHAR(50) NOT NULL UNIQUE,
  kapasitas_kursi SMALLINT UNSIGNED NOT NULL,
  CONSTRAINT chk_ruang_kapasitas CHECK (kapasitas_kursi > 0)
) ENGINE=InnoDB;

CREATE TABLE shift_praktikum (
  id_shift INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_periode INT UNSIGNED NOT NULL,
  id_mp INT UNSIGNED NOT NULL,
  id_ruang INT UNSIGNED NOT NULL,
  hari ENUM('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu') NOT NULL,
  jam_mulai TIME NOT NULL,
  jam_selesai TIME NOT NULL,
  kuota SMALLINT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_shift_ruang_waktu (id_periode, id_ruang, hari, jam_mulai),
  CONSTRAINT chk_shift_jam CHECK (jam_selesai > jam_mulai),
  CONSTRAINT chk_shift_kuota CHECK (kuota > 0),
  CONSTRAINT fk_shift_id_periode FOREIGN KEY (id_periode) REFERENCES periode_pendaftaran(id_periode) ON DELETE RESTRICT,
  CONSTRAINT fk_shift_id_mp FOREIGN KEY (id_mp) REFERENCES mata_praktikum(id_mp) ON DELETE RESTRICT,
  CONSTRAINT fk_shift_id_ruang FOREIGN KEY (id_ruang) REFERENCES ruang_lab(id_ruang) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE krs_semester (
  id_krs INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_user INT UNSIGNED NOT NULL,
  id_periode INT UNSIGNED NOT NULL,
  status ENUM('menunggu_verifikasi','terverifikasi','ditolak') NOT NULL DEFAULT 'menunggu_verifikasi',
  catatan_verifikasi VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_krs (id_user, id_periode),
  CONSTRAINT chk_krs_catatan CHECK (status <> 'ditolak' OR (catatan_verifikasi IS NOT NULL AND TRIM(catatan_verifikasi) <> '')),
  CONSTRAINT fk_krs_id_user FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE RESTRICT,
  CONSTRAINT fk_krs_id_periode FOREIGN KEY (id_periode) REFERENCES periode_pendaftaran(id_periode) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE krs_praktikum (
  id_krs_praktikum INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_krs INT UNSIGNED NOT NULL,
  id_mp INT UNSIGNED NOT NULL,
  UNIQUE KEY uq_krs_mp (id_krs, id_mp),
  CONSTRAINT fk_krsp_id_krs FOREIGN KEY (id_krs) REFERENCES krs_semester(id_krs) ON DELETE CASCADE,
  CONSTRAINT fk_krsp_id_mp FOREIGN KEY (id_mp) REFERENCES mata_praktikum(id_mp) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE jadwal_kuliah_krs (
  id_jadwal INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_krs INT UNSIGNED NOT NULL,
  nama_mata_kuliah VARCHAR(100) NOT NULL,
  hari ENUM('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu') NOT NULL,
  jam_mulai TIME NOT NULL,
  jam_selesai TIME NOT NULL,
  UNIQUE KEY uq_jadwal (id_krs, hari, jam_mulai),
  CONSTRAINT chk_jadwal_jam CHECK (jam_selesai > jam_mulai),
  CONSTRAINT fk_jadwal_id_krs FOREIGN KEY (id_krs) REFERENCES krs_semester(id_krs) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE pendaftaran_shift (
  id_pendaftaran INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_krs_praktikum INT UNSIGNED NOT NULL,
  id_shift INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pendaftaran_shift_id_krs_praktikum (id_krs_praktikum),
  CONSTRAINT fk_daftar_id_krs_praktikum FOREIGN KEY (id_krs_praktikum) REFERENCES krs_praktikum(id_krs_praktikum) ON DELETE RESTRICT,
  CONSTRAINT fk_daftar_id_shift FOREIGN KEY (id_shift) REFERENCES shift_praktikum(id_shift) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE pengajuan_tukar_shift (
  id_pengajuan INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_pendaftaran INT UNSIGNED NOT NULL,
  id_shift INT UNSIGNED NOT NULL,
  alasan VARCHAR(255) NOT NULL,
  status ENUM('menunggu','disetujui','ditolak') NOT NULL DEFAULT 'menunggu',
  catatan_keputusan VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_tukar_catatan CHECK (status <> 'ditolak' OR (catatan_keputusan IS NOT NULL AND TRIM(catatan_keputusan) <> '')),
  CONSTRAINT fk_tukar_id_pendaftaran FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran_shift(id_pendaftaran) ON DELETE RESTRICT,
  CONSTRAINT fk_tukar_id_shift FOREIGN KEY (id_shift) REFERENCES shift_praktikum(id_shift) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE notifikasi (
  id_notifikasi INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_user INT UNSIGNED NOT NULL,
  id_krs INT UNSIGNED NULL,
  id_pendaftaran INT UNSIGNED NULL,
  id_pengajuan INT UNSIGNED NULL,
  pesan VARCHAR(255) NOT NULL,
  status_baca ENUM('belum_dibaca','sudah_dibaca') NOT NULL DEFAULT 'belum_dibaca',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_notif_id_user FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE CASCADE,
  CONSTRAINT fk_notif_id_krs FOREIGN KEY (id_krs) REFERENCES krs_semester(id_krs) ON DELETE RESTRICT,
  CONSTRAINT fk_notif_id_pendaftaran FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran_shift(id_pendaftaran) ON DELETE RESTRICT,
  CONSTRAINT fk_notif_id_pengajuan FOREIGN KEY (id_pengajuan) REFERENCES pengajuan_tukar_shift(id_pengajuan) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE audit_logs (
  id_log INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  id_user INT UNSIGNED NOT NULL,
  aksi VARCHAR(50) NOT NULL,
  entitas ENUM('periode_pendaftaran','krs_semester','pendaftaran_shift','pengajuan_tukar_shift') NOT NULL,
  id_entitas INT UNSIGNED NOT NULL,
  keterangan VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_entitas (entitas, id_entitas),
  CONSTRAINT fk_audit_id_user FOREIGN KEY (id_user) REFERENCES users(id_user) ON DELETE RESTRICT
) ENGINE=InnoDB;

DELIMITER $$

CREATE TRIGGER trg_tukar_shift_bi BEFORE INSERT ON pengajuan_tukar_shift FOR EACH ROW
BEGIN
  IF NEW.id_shift = (SELECT id_shift FROM pendaftaran_shift WHERE id_pendaftaran = NEW.id_pendaftaran) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Shift tujuan harus berbeda dari shift asal';
  END IF;
END$$

CREATE TRIGGER trg_notifikasi_bi BEFORE INSERT ON notifikasi FOR EACH ROW
BEGIN
  IF (NEW.id_krs IS NOT NULL) + (NEW.id_pendaftaran IS NOT NULL) + (NEW.id_pengajuan IS NOT NULL) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Notifikasi harus punya tepat satu sumber';
  END IF;
END$$

CREATE TRIGGER trg_tukar_shift_bu BEFORE UPDATE ON pengajuan_tukar_shift FOR EACH ROW
BEGIN
  IF (NEW.id_shift <> OLD.id_shift OR NEW.id_pendaftaran <> OLD.id_pendaftaran) AND NEW.id_shift = (SELECT id_shift FROM pendaftaran_shift WHERE id_pendaftaran = NEW.id_pendaftaran) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Shift tujuan harus berbeda dari shift asal';
  END IF;
END$$

CREATE TRIGGER trg_notifikasi_bu BEFORE UPDATE ON notifikasi FOR EACH ROW
BEGIN
  IF (NEW.id_krs IS NOT NULL) + (NEW.id_pendaftaran IS NOT NULL) + (NEW.id_pengajuan IS NOT NULL) <> 1 THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Notifikasi harus punya tepat satu sumber';
  END IF;
END$$

DELIMITER ;

CREATE VIEW v_kuota_shift AS
SELECT s.id_shift, s.id_periode, s.id_mp, s.id_ruang, s.hari, s.jam_mulai, s.jam_selesai, s.kuota,
       COUNT(p.id_pendaftaran) AS terisi,
       s.kuota - COUNT(p.id_pendaftaran) AS sisa_kuota,
       IF(s.kuota > COUNT(p.id_pendaftaran), 'Tersedia', 'Penuh') AS status_shift
  FROM shift_praktikum s
  LEFT JOIN pendaftaran_shift p ON p.id_shift = s.id_shift
 GROUP BY s.id_shift, s.id_periode, s.id_mp, s.id_ruang, s.hari, s.jam_mulai, s.jam_selesai, s.kuota;
