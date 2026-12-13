import { expect } from '@playwright/test';

const ROLE_ENV = {
  mahasiswa: ['MAHASISWA_TEST_IDENTIFIER', 'MAHASISWA_TEST_PASSWORD'],
  koordinator: ['KOORDINATOR_TEST_IDENTIFIER', 'KOORDINATOR_TEST_PASSWORD'],
  kepala_lab: ['KEPALA_LAB_TEST_IDENTIFIER', 'KEPALA_LAB_TEST_PASSWORD']
};

export function requireCredential(role) {
  const [identifierName, passwordName] = ROLE_ENV[role];
  const identifier = process.env[identifierName];
  const password = process.env[passwordName];

  if (!identifier || !password) {
    throw new Error(`Environment variable tidak lengkap: ${identifierName} dan ${passwordName} wajib diisi.`);
  }

  return { identifier, password };
}

export async function login(page, role) {
  const { identifier, password } = requireCredential(role);

  await page.goto('/login');
  await page.getByLabel('Email atau NIM / NIP').fill(identifier);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();

  await expect(page).not.toHaveURL(/\/login$/);
  await expect.poll(
    () => page.evaluate(() => Boolean(localStorage.getItem('jadwalprak_token')))
  ).toBe(true);
}

export async function logout(page) {
  await page.getByRole('button', { name: /keluar|logout/i }).click();
  await expect(page).toHaveURL(/\/login$/);
}

export async function apiRequest(page, path, options = {}) {
  return page.evaluate(async ({ path, options }) => {
    const token = localStorage.getItem('jadwalprak_token');
    const response = await fetch(`http://localhost:3000/api${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers
      }
    });
    const body = await response.json().catch(() => null);
    return { ok: response.ok, status: response.status, body };
  }, { path, options });
}
