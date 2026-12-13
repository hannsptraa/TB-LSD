CREATE TABLE IF NOT EXISTS auth_sessions (
    jti CHAR(36) NOT NULL PRIMARY KEY,
    id_user INT UNSIGNED NOT NULL,
    expires_at DATETIME NOT NULL,
    revoked_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_auth_sessions_user_expiry (id_user, expires_at),
    CONSTRAINT fk_auth_sessions_user
        FOREIGN KEY (id_user)
        REFERENCES users (id_user)
        ON DELETE CASCADE
) ENGINE=InnoDB
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
