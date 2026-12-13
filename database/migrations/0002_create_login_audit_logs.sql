CREATE TABLE IF NOT EXISTS login_audit_logs (
    id_log BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    id_user INT UNSIGNED NULL,
    identitas_dicoba VARCHAR(100) NOT NULL,
    ip_address VARCHAR(45) NULL,
    status ENUM('berhasil', 'gagal') NOT NULL,
    alasan VARCHAR(40) NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_login_audit_user_time (id_user, created_at),
    KEY idx_login_audit_status_time (status, created_at),
    CONSTRAINT fk_login_audit_user
        FOREIGN KEY (id_user)
        REFERENCES users (id_user)
        ON DELETE SET NULL
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
