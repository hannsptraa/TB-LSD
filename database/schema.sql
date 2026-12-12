-- =====================================================================
-- schema.sql - JadwalPrak: Sistem Pendaftaran Jadwal Praktikum
-- Tahap 3: Database Design & Data Architecture (Magang LSD 2026 - Lot 3)
-- Kelompok : Naufal, Fazila, Reyhan
-- DBMS     : MySQL 8.0.16+ dan MariaDB 10.4+ (100% kompatibel tanpa Error 3823)
-- Isi      : 12 tabel (3NF) + 4 trigger validasi FK + 1 view (v_kuota_shift).
-- Urutan   : Jalankan schema.sql LEBIH DULU, lalu jalankan sample_data.sql.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS jadwalprak
    DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE jadwalprak;

-- Hapus objek lama (urutan terbalik dari ketergantungan FK) agar skrip idempoten
DROP VIEW IF EXISTS v_kuota_shift;
DROP TRIGGER IF EXISTS trg_notifikasi_bi;
DROP TRIGGER IF EXISTS trg_notifikasi_bu;
DROP TRIGGER IF EXISTS trg_tukar_shift_bi;
DROP TRIGGER IF EXISTS trg_tukar_shift_bu;
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS notifikasi;
DROP TABLE IF EXISTS pengajuan_tukar_shift;
DROP TABLE IF EXISTS pendaftaran_shift;
DROP TABLE IF EXISTS jadwal_kuliah_krs;
DROP TABLE IF EXISTS krs_praktikum;
DROP TABLE IF EXISTS krs_semester;
DROP TABLE IF EXISTS shift_praktikum;
DROP TABLE IF EXISTS ruang_lab;
DROP TABLE IF EXISTS mata_praktikum;
DROP TABLE IF EXISTS periode_pendaftaran;
DROP TABLE IF EXISTS users;

-- ---------------------------------------------------------------------
-- 1. Tabel users: Akun pengguna 3 aktor (UC-01, UC-02, FR-01, FR-02)
-- ---------------------------------------------------------------------
CREATE TABLE users (
    id_user INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID pengguna',
    nomor_induk VARCHAR(20) NOT NULL COMMENT 'NIM (mahasiswa/asisten) atau NIP (dosen)',
    nama VARCHAR(100) NOT NULL COMMENT 'Nama lengkap',
    email VARCHAR(100) NOT NULL COMMENT 'Email untuk login',
    password_hash VARCHAR(255) NOT NULL COMMENT 'Kata sandi ter-hash (bcrypt)',
    role ENUM('mahasiswa','koordinator','kepala_lab') NOT NULL DEFAULT 'mahasiswa' COMMENT 'Peran RBAC (BR-07, BR-12)',
    status_aktif TINYINT(1) NOT NULL DEFAULT 1 COMMENT '1 = akun aktif, 0 = nonaktif',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu data dibuat',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Waktu data terakhir diubah',
    PRIMARY KEY (id_user),
    UNIQUE KEY uq_users_nomor_induk (nomor_induk),
    UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Akun pengguna 3 aktor (UC-01, UC-02, FR-01, FR-02)';

-- ---------------------------------------------------------------------
-- 2. Tabel periode_pendaftaran: Semester dan masa buka-tutup pendaftaran (UC-13, FR-13, BR-10)
-- ---------------------------------------------------------------------
CREATE TABLE periode_pendaftaran (
    id_periode INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID periode',
    tahun_ajaran VARCHAR(9) NOT NULL COMMENT 'Contoh: 2026/2027',
    semester ENUM('Ganjil','Genap') NOT NULL COMMENT 'Semester',
    tanggal_buka DATETIME NOT NULL COMMENT 'Waktu pendaftaran dibuka otomatis',
    tanggal_tutup DATETIME NOT NULL COMMENT 'Waktu pendaftaran ditutup otomatis',
    mode_override ENUM('otomatis','buka_manual','tutup_manual') NOT NULL DEFAULT 'otomatis' COMMENT 'Kontrol buka/tutup paksa Koordinator',
    is_aktif TINYINT(1) NOT NULL DEFAULT 0 COMMENT '1 = semester berjalan',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu data dibuat',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Waktu data terakhir diubah',
    PRIMARY KEY (id_periode),
    UNIQUE KEY uq_periode_tahun_semester (tahun_ajaran, semester),
    CONSTRAINT ck_periode_rentang_waktu CHECK (tanggal_tutup > tanggal_buka)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Semester dan masa buka-tutup pendaftaran (UC-13, FR-13, BR-10)';

-- ---------------------------------------------------------------------
-- 3. Tabel mata_praktikum: Master mata praktikum (UC-02, FR-02)
-- ---------------------------------------------------------------------
CREATE TABLE mata_praktikum (
    id_mp INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID mata praktikum',
    kode_mp VARCHAR(10) NOT NULL COMMENT 'Kode mata praktikum',
    nama_mp VARCHAR(100) NOT NULL COMMENT 'Nama mata praktikum',
    PRIMARY KEY (id_mp),
    UNIQUE KEY uq_mata_praktikum_kode_mp (kode_mp)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master mata praktikum (FR-02)';

-- ---------------------------------------------------------------------
-- 4. Tabel ruang_lab: Master ruang laboratorium (UC-02, FR-02)
-- ---------------------------------------------------------------------
CREATE TABLE ruang_lab (
    id_ruang INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID ruang',
    nama_ruang VARCHAR(50) NOT NULL COMMENT 'Nama ruang laboratorium',
    kapasitas_kursi SMALLINT UNSIGNED NOT NULL COMMENT 'Jumlah kursi fisik ruang',
    PRIMARY KEY (id_ruang),
    UNIQUE KEY uq_ruang_lab_nama_ruang (nama_ruang),
    CONSTRAINT ck_ruang_kapasitas CHECK (kapasitas_kursi > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Master ruang laboratorium (FR-02)';

-- ---------------------------------------------------------------------
-- 5. Tabel shift_praktikum: Jadwal shift praktikum per semester (UC-02, UC-03, FR-02, FR-03)
-- ---------------------------------------------------------------------
CREATE TABLE shift_praktikum (
    id_shift INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID shift',
    id_periode INT UNSIGNED NOT NULL COMMENT 'Semester shift ini berlaku',
    id_mp INT UNSIGNED NOT NULL COMMENT 'Mata praktikum',
    id_ruang INT UNSIGNED NOT NULL COMMENT 'Ruang laboratorium',
    hari ENUM('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu') NOT NULL COMMENT 'Hari pelaksanaan shift',
    jam_mulai TIME NOT NULL COMMENT 'Jam mulai shift',
    jam_selesai TIME NOT NULL COMMENT 'Jam selesai shift',
    kuota SMALLINT UNSIGNED NOT NULL COMMENT 'Kapasitas peserta shift (sisa kuota dihitung di v_kuota_shift)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu data dibuat',
    PRIMARY KEY (id_shift),
    UNIQUE KEY uq_shift_ruang_waktu (id_periode, id_ruang, hari, jam_mulai),
    KEY idx_shift_periode_mp (id_periode, id_mp),
    CONSTRAINT fk_shift_praktikum_id_periode FOREIGN KEY (id_periode) REFERENCES periode_pendaftaran (id_periode)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_shift_praktikum_id_mp FOREIGN KEY (id_mp) REFERENCES mata_praktikum (id_mp)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_shift_praktikum_id_ruang FOREIGN KEY (id_ruang) REFERENCES ruang_lab (id_ruang)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT ck_shift_jam CHECK (jam_selesai > jam_mulai),
    CONSTRAINT ck_shift_kuota CHECK (kuota > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Jadwal shift praktikum per semester (FR-02, FR-03)';

-- ---------------------------------------------------------------------
-- 6. Tabel krs_semester: Header KRS mahasiswa per semester (UC-12, UC-05, FR-12, FR-05, BR-03)
-- ---------------------------------------------------------------------
CREATE TABLE krs_semester (
    id_krs INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID KRS',
    id_user INT UNSIGNED NOT NULL COMMENT 'Mahasiswa pemilik KRS',
    id_periode INT UNSIGNED NOT NULL COMMENT 'Semester KRS',
    status ENUM('menunggu_verifikasi','terverifikasi','ditolak') NOT NULL DEFAULT 'menunggu_verifikasi' COMMENT 'Status verifikasi KRS',
    catatan_verifikasi VARCHAR(255) NULL COMMENT 'Catatan Koordinator (wajib jika ditolak)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu data dibuat',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Waktu data terakhir diubah',
    PRIMARY KEY (id_krs),
    UNIQUE KEY uq_krs_user_periode (id_user, id_periode),
    CONSTRAINT fk_krs_semester_id_user FOREIGN KEY (id_user) REFERENCES users (id_user)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_krs_semester_id_periode FOREIGN KEY (id_periode) REFERENCES periode_pendaftaran (id_periode)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT ck_krs_catatan_ditolak CHECK (status <> 'ditolak' OR (catatan_verifikasi IS NOT NULL AND TRIM(catatan_verifikasi) <> ''))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Header KRS mahasiswa per semester (UC-12, UC-05, FR-12, FR-05, BR-03)';

-- ---------------------------------------------------------------------
-- 7. Tabel krs_praktikum: Detail KRS praktikum yang diambil (Junction Table M:N)
-- ---------------------------------------------------------------------
CREATE TABLE krs_praktikum (
    id_krs_praktikum INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID baris praktikum pada KRS',
    id_krs INT UNSIGNED NOT NULL COMMENT 'KRS induk',
    id_mp INT UNSIGNED NOT NULL COMMENT 'Mata praktikum yang diambil',
    PRIMARY KEY (id_krs_praktikum),
    UNIQUE KEY uq_krs_praktikum (id_krs, id_mp),
    CONSTRAINT fk_krs_praktikum_id_krs FOREIGN KEY (id_krs) REFERENCES krs_semester (id_krs)
        ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_krs_praktikum_id_mp FOREIGN KEY (id_mp) REFERENCES mata_praktikum (id_mp)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Detail KRS: praktikum yang diambil (junction KRS dan mata praktikum)';

-- ---------------------------------------------------------------------
-- 8. Tabel jadwal_kuliah_krs: Detail jadwal kuliah reguler mahasiswa untuk cek bentrok (UC-12, UC-14)
-- ---------------------------------------------------------------------
CREATE TABLE jadwal_kuliah_krs (
    id_jadwal INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID jadwal kuliah',
    id_krs INT UNSIGNED NOT NULL COMMENT 'KRS induk',
    nama_mata_kuliah VARCHAR(100) NOT NULL COMMENT 'Nama mata kuliah reguler',
    hari ENUM('Senin','Selasa','Rabu','Kamis','Jumat','Sabtu') NOT NULL COMMENT 'Hari kuliah',
    jam_mulai TIME NOT NULL COMMENT 'Jam mulai kuliah',
    jam_selesai TIME NOT NULL COMMENT 'Jam selesai kuliah',
    PRIMARY KEY (id_jadwal),
    UNIQUE KEY uq_jadwal_krs_waktu (id_krs, hari, jam_mulai),
    CONSTRAINT fk_jadwal_kuliah_krs_id_krs FOREIGN KEY (id_krs) REFERENCES krs_semester (id_krs)
        ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT ck_jadwal_jam CHECK (jam_selesai > jam_mulai)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Detail KRS: jadwal kuliah mahasiswa untuk cek bentrok (FR-12, FR-14)';

-- ---------------------------------------------------------------------
-- 9. Tabel pendaftaran_shift: Satu shift aktif per praktikum di KRS (UC-04, BR-01)
-- ---------------------------------------------------------------------
CREATE TABLE pendaftaran_shift (
    id_pendaftaran INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID pendaftaran',
    id_krs_praktikum INT UNSIGNED NOT NULL COMMENT 'Praktikum pada KRS (UNIQUE = satu shift aktif per praktikum)',
    id_shift INT UNSIGNED NOT NULL COMMENT 'Shift aktif saat ini',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu pendaftaran awal',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Waktu perubahan shift terakhir',
    PRIMARY KEY (id_pendaftaran),
    UNIQUE KEY uq_pendaftaran_shift_id_krs_praktikum (id_krs_praktikum),
    KEY idx_pendaftaran_id_shift (id_shift),
    CONSTRAINT fk_pendaftaran_shift_id_krs_praktikum FOREIGN KEY (id_krs_praktikum) REFERENCES krs_praktikum (id_krs_praktikum)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_pendaftaran_shift_id_shift FOREIGN KEY (id_shift) REFERENCES shift_praktikum (id_shift)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pendaftaran shift: satu shift aktif per praktikum di KRS (UC-04, BR-01)';

-- ---------------------------------------------------------------------
-- 10. Tabel pengajuan_tukar_shift: Pengajuan tukar shift dan keputusannya (UC-06, UC-07, BR-04..06)
-- ---------------------------------------------------------------------
CREATE TABLE pengajuan_tukar_shift (
    id_pengajuan INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID pengajuan',
    id_pendaftaran INT UNSIGNED NOT NULL COMMENT 'Pendaftaran yang ingin dipindah',
    id_shift_asal INT UNSIGNED NOT NULL COMMENT 'Shift saat pengajuan dibuat',
    id_shift_tujuan INT UNSIGNED NOT NULL COMMENT 'Shift yang dituju',
    alasan VARCHAR(255) NOT NULL COMMENT 'Alasan pengajuan (wajib)',
    status ENUM('menunggu','disetujui','ditolak') NOT NULL DEFAULT 'menunggu' COMMENT 'Status pengajuan',
    catatan_keputusan VARCHAR(255) NULL COMMENT 'Catatan Koordinator (wajib jika ditolak)',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu pengajuan dibuat',
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT 'Waktu keputusan disimpan',
    PRIMARY KEY (id_pengajuan),
    KEY idx_tukar_status (status),
    CONSTRAINT fk_pengajuan_tukar_shift_id_pendaftaran FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran_shift (id_pendaftaran)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_pengajuan_tukar_shift_id_shift_asal FOREIGN KEY (id_shift_asal) REFERENCES shift_praktikum (id_shift)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_pengajuan_tukar_shift_id_shift_tujuan FOREIGN KEY (id_shift_tujuan) REFERENCES shift_praktikum (id_shift)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT ck_tukar_catatan_ditolak CHECK (status <> 'ditolak' OR (catatan_keputusan IS NOT NULL AND TRIM(catatan_keputusan) <> ''))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Pengajuan tukar shift dan keputusannya (UC-06, UC-07, BR-04..06)';

-- ---------------------------------------------------------------------
-- 11. Tabel notifikasi: Notifikasi perubahan status untuk pengguna (UC-10, FR-10)
-- ---------------------------------------------------------------------
CREATE TABLE notifikasi (
    id_notifikasi INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID notifikasi',
    id_user INT UNSIGNED NOT NULL COMMENT 'Penerima notifikasi',
    id_krs INT UNSIGNED NULL COMMENT 'Terisi jika terkait KRS',
    id_pendaftaran INT UNSIGNED NULL COMMENT 'Terisi jika terkait pendaftaran',
    id_pengajuan INT UNSIGNED NULL COMMENT 'Terisi jika terkait tukar shift',
    pesan VARCHAR(255) NOT NULL COMMENT 'Isi notifikasi',
    status_baca ENUM('belum_dibaca','sudah_dibaca') NOT NULL DEFAULT 'belum_dibaca' COMMENT 'Status baca',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu notifikasi dibuat',
    PRIMARY KEY (id_notifikasi),
    KEY idx_notifikasi_user_baca (id_user, status_baca),
    CONSTRAINT fk_notifikasi_id_user FOREIGN KEY (id_user) REFERENCES users (id_user)
        ON DELETE CASCADE ON UPDATE RESTRICT,
    CONSTRAINT fk_notifikasi_id_krs FOREIGN KEY (id_krs) REFERENCES krs_semester (id_krs)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_notifikasi_id_pendaftaran FOREIGN KEY (id_pendaftaran) REFERENCES pendaftaran_shift (id_pendaftaran)
        ON DELETE RESTRICT ON UPDATE RESTRICT,
    CONSTRAINT fk_notifikasi_id_pengajuan FOREIGN KEY (id_pengajuan) REFERENCES pengajuan_tukar_shift (id_pengajuan)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Notifikasi perubahan status untuk pengguna (UC-10, FR-10)';

-- ---------------------------------------------------------------------
-- 12. Tabel audit_logs: Jejak audit pelaku dan waktu setiap keputusan (NFR-06)
-- ---------------------------------------------------------------------
CREATE TABLE audit_logs (
    id_log INT UNSIGNED NOT NULL AUTO_INCREMENT COMMENT 'ID log',
    id_user INT UNSIGNED NOT NULL COMMENT 'Pelaku aksi',
    aksi VARCHAR(50) NOT NULL COMMENT 'Jenis aksi, contoh: VERIFIKASI_KRS',
    entitas ENUM('periode_pendaftaran','krs_semester','pendaftaran_shift','pengajuan_tukar_shift') NOT NULL COMMENT 'Tabel transaksi yang dikenai aksi',
    id_entitas INT UNSIGNED NOT NULL COMMENT 'ID baris pada tabel entitas (referensi lunak, append-only)',
    keterangan VARCHAR(255) NULL COMMENT 'Detail singkat perubahan status',
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT 'Waktu aksi tercatat',
    PRIMARY KEY (id_log),
    KEY idx_audit_entitas (entitas, id_entitas),
    CONSTRAINT fk_audit_logs_id_user FOREIGN KEY (id_user) REFERENCES users (id_user)
        ON DELETE RESTRICT ON UPDATE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='Jejak audit: pelaku dan waktu setiap keputusan (NFR-06)';

-- ---------------------------------------------------------------------
-- Trigger Validasi Kolom Foreign Key (Kompatibel MySQL 8.0 & MariaDB 10.4+)
-- Menggantikan CHECK pada kolom FK untuk menghindari MySQL 8.0 Error 3823
-- ---------------------------------------------------------------------
DELIMITER $$

CREATE TRIGGER trg_tukar_shift_bi
BEFORE INSERT ON pengajuan_tukar_shift
FOR EACH ROW
BEGIN
    IF NEW.id_shift_asal = NEW.id_shift_tujuan THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ck_tukar_beda_shift: id_shift_asal tidak boleh sama dengan id_shift_tujuan';
    END IF;
END$$

CREATE TRIGGER trg_tukar_shift_bu
BEFORE UPDATE ON pengajuan_tukar_shift
FOR EACH ROW
BEGIN
    IF NEW.id_shift_asal = NEW.id_shift_tujuan THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ck_tukar_beda_shift: id_shift_asal tidak boleh sama dengan id_shift_tujuan';
    END IF;
END$$

CREATE TRIGGER trg_notifikasi_bi
BEFORE INSERT ON notifikasi
FOR EACH ROW
BEGIN
    IF ((NEW.id_krs IS NOT NULL) + (NEW.id_pendaftaran IS NOT NULL) + (NEW.id_pengajuan IS NOT NULL)) <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ck_notifikasi_satu_referensi: tepat satu dari (id_krs, id_pendaftaran, id_pengajuan) wajib terisi';
    END IF;
END$$

CREATE TRIGGER trg_notifikasi_bu
BEFORE UPDATE ON notifikasi
FOR EACH ROW
BEGIN
    IF ((NEW.id_krs IS NOT NULL) + (NEW.id_pendaftaran IS NOT NULL) + (NEW.id_pengajuan IS NOT NULL)) <> 1 THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'ck_notifikasi_satu_referensi: tepat satu dari (id_krs, id_pendaftaran, id_pengajuan) wajib terisi';
    END IF;
END$$

DELIMITER ;

-- ---------------------------------------------------------------------
-- View v_kuota_shift: Sisa kuota dihitung real-time (FR-03, 03.AD, 09.AD)
-- Sisa kuota TIDAK disimpan sebagai kolom fisik agar murni 3NF (bebas redundansi).
-- ---------------------------------------------------------------------
CREATE VIEW v_kuota_shift AS
SELECT s.id_shift, s.id_periode, s.id_mp, s.id_ruang, s.hari, s.jam_mulai, s.jam_selesai, s.kuota,
       COUNT(p.id_pendaftaran) AS terisi,
       s.kuota - COUNT(p.id_pendaftaran) AS sisa_kuota,
       CASE WHEN s.kuota - COUNT(p.id_pendaftaran) > 0 THEN 'Tersedia' ELSE 'Penuh' END AS status_shift
FROM shift_praktikum s
LEFT JOIN pendaftaran_shift p ON p.id_shift = s.id_shift
GROUP BY s.id_shift, s.id_periode, s.id_mp, s.id_ruang, s.hari, s.jam_mulai, s.jam_selesai, s.kuota;
