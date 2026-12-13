import { createHash } from 'node:crypto';

const MAX_FAILED_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map();

const createKey = (ipAddress, identifier) =>
    createHash('sha256')
        .update(`${ipAddress}\0${identifier.trim().toLowerCase()}`)
        .digest('hex');

export function recordFailedLogin(ipAddress, identifier, now = Date.now()) {
    for (const [key, record] of failures) {
        if (record.expiresAt <= now) {
            failures.delete(key);
        }
    }

    const key = createKey(ipAddress, identifier);
    const existing = failures.get(key);
    const record = existing && existing.expiresAt > now
        ? existing
        : { count: 0, expiresAt: now + WINDOW_MS };

    record.count = Math.min(record.count + 1, MAX_FAILED_ATTEMPTS);
    failures.set(key, record);

    return {
        limited: record.count >= MAX_FAILED_ATTEMPTS,
        retryAfterSeconds: Math.max(
            1,
            Math.ceil((record.expiresAt - now) / 1000)
        )
    };
}

export function clearFailedLogins(ipAddress, identifier) {
    failures.delete(createKey(ipAddress, identifier));
}
