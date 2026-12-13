import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import jwt from 'jsonwebtoken';
import mysql from 'mysql2/promise';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';

const TEST_DATABASE = 'jadwal_prak_test';
const TEST_JWT_SECRET = 'jadwalprak-test-only-signing-key';

// Pin the API test connection to its dedicated database before importing app code.
process.env.DB_NAME = TEST_DATABASE;
process.env.JWT_SECRET = TEST_JWT_SECRET;

let server;
let db;
let fixtureConnection;
let baseUrl;
let activeUserId;
let inactiveUserId;
let activeIdentifier;
let inactiveIdentifier;
let unknownIdentifier;
let fixtureAuditDescription;
const fixturePassword = 'ApiTestPassword123!';

before(async () => {
    const connectionConfig = {
        host: process.env.DB_HOST || '127.0.0.1',
        port: Number(process.env.DB_PORT || 3306),
        user: process.env.DB_USER || 'root',
        password: process.env.DB_PASSWORD || ''
    };
    const adminConnection = await mysql.createConnection(connectionConfig);

    try {
        await adminConnection.query(
            `CREATE DATABASE IF NOT EXISTS \`${TEST_DATABASE}\`
             CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
        );
    } finally {
        await adminConnection.end();
    }

    fixtureConnection = await mysql.createConnection({
        ...connectionConfig,
        database: TEST_DATABASE
    });

    await fixtureConnection.query(`
        CREATE TABLE IF NOT EXISTS users (
            id_user INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            nomor_induk VARCHAR(20) NOT NULL UNIQUE,
            nama VARCHAR(100) NOT NULL,
            email VARCHAR(100) NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            role ENUM('mahasiswa', 'koordinator', 'kepala_lab') NOT NULL,
            status_aktif TINYINT(1) NOT NULL DEFAULT 1,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
                ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB
    `);
    await fixtureConnection.query(`
        CREATE TABLE IF NOT EXISTS audit_logs (
            id_log INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
            id_user INT UNSIGNED NOT NULL,
            aksi VARCHAR(50) NOT NULL,
            entitas VARCHAR(50) NOT NULL,
            id_entitas INT UNSIGNED NOT NULL,
            keterangan VARCHAR(255) NULL,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB
    `);

    const migration = await readFile(
        new URL('../../database/migrations/0001_create_auth_sessions.sql', import.meta.url),
        'utf8'
    );
    await fixtureConnection.query(migration);
    const auditMigration = await readFile(
        new URL('../../database/migrations/0002_create_login_audit_logs.sql', import.meta.url),
        'utf8'
    );
    await fixtureConnection.query(auditMigration);

    const suffix = randomUUID().replaceAll('-', '').slice(0, 18);
    activeIdentifier = `T${suffix}`.slice(0, 20);
    inactiveIdentifier = `I${suffix}`.slice(0, 20);
    unknownIdentifier = `U${suffix}`.slice(0, 20);
    fixtureAuditDescription = `API test dashboard log ${suffix}`;
    const passwordHash = await bcrypt.hash(fixturePassword, 4);

    const [activeResult] = await fixtureConnection.execute(
        `INSERT INTO users (nomor_induk, nama, email, password_hash, role)
         VALUES (?, ?, ?, ?, 'koordinator')`,
        [
            activeIdentifier,
            'API Test Active User',
            `active-${suffix}@example.test`,
            passwordHash
        ]
    );
    activeUserId = activeResult.insertId;

    const [inactiveResult] = await fixtureConnection.execute(
        `INSERT INTO users (
            nomor_induk, nama, email, password_hash, role, status_aktif
         )
         VALUES (?, ?, ?, ?, 'mahasiswa', 0)`,
        [
            inactiveIdentifier,
            'API Test Inactive User',
            `inactive-${suffix}@example.test`,
            passwordHash
        ]
    );
    inactiveUserId = inactiveResult.insertId;

    const [{ default: app }, databaseModule] = await Promise.all([
        import('../src/app.js'),
        import('../src/config/database.js')
    ]);

    db = databaseModule.default;
    server = app.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    assert.ok(address && typeof address === 'object');
    baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }

    if (db) {
        await db.end();
    }

    if (fixtureConnection) {
        if (activeUserId || inactiveUserId) {
            const userIds = [activeUserId, inactiveUserId].filter(Boolean);
            const placeholders = userIds.map(() => '?').join(', ');
            await fixtureConnection.execute(
                'DELETE FROM audit_logs WHERE keterangan = ?',
                [fixtureAuditDescription]
            );
            await fixtureConnection.execute(
                `DELETE FROM login_audit_logs
                 WHERE identitas_dicoba IN (?, ?, ?)`,
                [activeIdentifier, inactiveIdentifier, unknownIdentifier]
            );
            await fixtureConnection.execute(
                `DELETE FROM auth_sessions WHERE id_user IN (${placeholders})`,
                userIds
            );
            await fixtureConnection.execute(
                `DELETE FROM users WHERE id_user IN (${placeholders})`,
                userIds
            );
        }
        await fixtureConnection.end();
    }
});

test('GET /api/health reports that the API is available', async () => {
    const response = await fetch(`${baseUrl}/api/health`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
});

test('GET /api/health/database connects only to jadwal_prak_test', async () => {
    const response = await fetch(`${baseUrl}/api/health/database`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.database, TEST_DATABASE);
});

test('GET /api/audit-logs/recent is coordinator-only and validates its limit', async () => {
    const unauthenticatedResponse = await fetch(
        `${baseUrl}/api/audit-logs/recent`
    );
    assert.equal(unauthenticatedResponse.status, 401);

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            identifier: activeIdentifier,
            password: fixturePassword
        })
    });
    const loginBody = await loginResponse.json();
    assert.equal(loginResponse.status, 200);

    await fixtureConnection.execute(
        `INSERT INTO audit_logs (
            id_user, aksi, entitas, id_entitas, keterangan, created_at
         )
        VALUES (?, 'API_TEST', 'krs_semester', 1, ?, '9999-12-31 23:59:59')`,
        [activeUserId, fixtureAuditDescription]
    );

    const response = await fetch(
        `${baseUrl}/api/audit-logs/recent?limit=1`,
        {
            headers: {
                Authorization: `Bearer ${loginBody.data.token}`
            }
        }
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
    assert.equal(body.data.logs.length, 1);
    assert.equal(body.data.logs[0].keterangan, fixtureAuditDescription);

    const invalidLimitResponse = await fetch(
        `${baseUrl}/api/audit-logs/recent?limit=21`,
        {
            headers: {
                Authorization: `Bearer ${loginBody.data.token}`
            }
        }
    );
    const invalidLimitBody = await invalidLimitResponse.json();
    assert.equal(invalidLimitResponse.status, 400);
    assert.equal(invalidLimitBody.success, false);
    assert.equal(invalidLimitBody.data, null);

    await fixtureConnection.execute(
        "UPDATE users SET role = 'mahasiswa' WHERE id_user = ?",
        [activeUserId]
    );
    try {
        const forbiddenResponse = await fetch(
            `${baseUrl}/api/audit-logs/recent`,
            {
                headers: {
                    Authorization: `Bearer ${loginBody.data.token}`
                }
            }
        );
        assert.equal(forbiddenResponse.status, 403);
    } finally {
        await fixtureConnection.execute(
            "UPDATE users SET role = 'koordinator' WHERE id_user = ?",
            [activeUserId]
        );
    }
});

test('GET /api/auth/me rejects a request without a token', async () => {
    const response = await fetch(`${baseUrl}/api/auth/me`);
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
    assert.equal(typeof body.message, 'string');
    assert.equal(body.data, null);
});

test('GET /api/auth/me rejects a malformed token with the standard response shape', async () => {
    const response = await fetch(`${baseUrl}/api/auth/me`, {
        headers: {
            Authorization: 'Bearer not-a-jwt'
        }
    });
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.equal(body.success, false);
    assert.equal(typeof body.message, 'string');
    assert.equal(body.data, null);
});

test('login, /me, and logout create then revoke a persistent session', async () => {
    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            identifier: activeIdentifier,
            password: fixturePassword
        })
    });
    const loginBody = await loginResponse.json();

    assert.equal(loginResponse.status, 200);
    assert.equal(loginBody.success, true);
    assert.equal(typeof loginBody.data.token, 'string');

    const token = loginBody.data.token;
    const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    const meBody = await meResponse.json();

    assert.equal(meResponse.status, 200);
    assert.equal(meBody.data.user.id_user, activeUserId);

    const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    const logoutBody = await logoutResponse.json();

    assert.equal(logoutResponse.status, 200);
    assert.equal(logoutBody.success, true);
    assert.equal(logoutBody.data.loggedOut, true);

    const revokedResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    const revokedBody = await revokedResponse.json();

    assert.equal(revokedResponse.status, 401);
    assert.equal(revokedBody.success, false);
    assert.equal(revokedBody.data, null);
});

test('login rejects an inactive account with the standard response shape', async () => {
    const response = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            identifier: inactiveIdentifier,
            password: fixturePassword
        })
    });
    const body = await response.json();

    assert.equal(response.status, 403);
    assert.equal(body.success, false);
    assert.equal(typeof body.message, 'string');
    assert.equal(body.data, null);
});

test('GET /api/auth/me rejects an expired token', async () => {
    const token = jwt.sign(
        { id_user: activeUserId },
        TEST_JWT_SECRET,
        {
            expiresIn: '-1s',
            algorithm: 'HS256',
            jwtid: randomUUID()
        }
    );
    const response = await fetch(`${baseUrl}/api/auth/me`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });
    const body = await response.json();

    assert.equal(response.status, 401);
    assert.match(body.message, /kedaluwarsa/i);
    assert.equal(body.data, null);
});

test('GET /api/auth/me rejects a session after its account is deactivated', async () => {
    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            identifier: activeIdentifier,
            password: fixturePassword
        })
    });
    const loginBody = await loginResponse.json();
    assert.equal(loginResponse.status, 200);

    await fixtureConnection.execute(
        'UPDATE users SET status_aktif = 0 WHERE id_user = ?',
        [activeUserId]
    );

    try {
        const response = await fetch(`${baseUrl}/api/auth/me`, {
            headers: {
                Authorization: `Bearer ${loginBody.data.token}`
            }
        });

        const body = await response.json();

        assert.equal(response.status, 401);
        assert.equal(body.success, false);
        assert.equal(body.data, null);
    } finally {
        await fixtureConnection.execute(
            'UPDATE users SET status_aktif = 1 WHERE id_user = ?',
            [activeUserId]
        );
    }
});

test('only failed logins count toward the limit and successful login clears failures', async () => {
    for (let attempt = 1; attempt <= 5; attempt += 1) {
        const response = await fetch(`${baseUrl}/api/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                identifier: activeIdentifier,
                password: 'DefinitelyWrongPassword!'
            })
        });

        assert.equal(response.status, attempt === 5 ? 429 : 401);
        if (attempt === 5) {
            assert.ok(Number(response.headers.get('retry-after')) > 0);
        }
    }

    const successResponse = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            identifier: activeIdentifier,
            password: fixturePassword
        })
    });
    const successBody = await successResponse.json();

    assert.equal(successResponse.status, 200);
    assert.equal(successBody.success, true);

    const [auditRows] = await fixtureConnection.execute(
        `SELECT identitas_dicoba, ip_address, status, alasan
         FROM login_audit_logs
         WHERE identitas_dicoba = ?`,
        [activeIdentifier]
    );
    assert.equal(
        auditRows.filter((row) => row.status === 'gagal' && row.alasan === 'kredensial_salah').length,
        5
    );
    assert.ok(auditRows.some((row) => row.status === 'berhasil'));
    assert.ok(auditRows.every((row) => !JSON.stringify(row).includes(fixturePassword)));
    assert.ok(!JSON.stringify(auditRows).includes(successBody.data.token));
    assert.ok(auditRows.every((row) => row.ip_address));

    const [auditColumns] = await fixtureConnection.query(
        'SHOW COLUMNS FROM login_audit_logs'
    );
    assert.ok(
        auditColumns.every((column) => !/password|token/i.test(column.Field))
    );

    const unknownResponse = await fetch(`${baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            identifier: unknownIdentifier,
            password: 'UnknownAccountPassword!'
        })
    });
    assert.equal(unknownResponse.status, 401);

    const [unknownAudit] = await fixtureConnection.execute(
        `SELECT id_user, status
         FROM login_audit_logs
         WHERE identitas_dicoba = ?`,
        [unknownIdentifier]
    );
    assert.equal(unknownAudit.length, 1);
    assert.equal(unknownAudit[0].id_user, null);
    assert.equal(unknownAudit[0].status, 'gagal');
});
