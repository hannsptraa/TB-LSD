import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Verifikasi KRS koordinator', () => {
  test('menampilkan daftar verifikasi KRS', async ({ page }) => {
    await login(page, 'koordinator');
    await page.goto('/koordinator/verifikasi-krs');
    await expect(page.getByRole('heading', { name: /Verifikasi Data KRS/i })).toBeVisible();
  });

  test('API verifikasi dapat dibaca koordinator', async ({ page }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/krs/verifikasi');
    expect(result.status).toBe(200);
    expect(result.body.success).toBe(true);
  });

  test('mahasiswa tidak dapat mengakses verifikasi KRS', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/koordinator/verifikasi-krs');
    await expect(page).not.toHaveURL(/verifikasi-krs/);
  });

  test('endpoint verifikasi menolak request tanpa autentikasi', async ({ request }) => {
    const response = await request.get('http://localhost:3000/api/krs/verifikasi');
    expect(response.status()).toBe(401);
  });
});
