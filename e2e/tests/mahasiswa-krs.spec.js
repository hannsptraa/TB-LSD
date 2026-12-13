import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('KRS mahasiswa', () => {
  test('halaman KRS menampilkan data dari API', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/krs');
    await expect(page.getByRole('heading', { name: /Data KRS/i })).toBeVisible();
  });

  test('endpoint KRS menolak request tanpa autentikasi', async ({ request }) => {
    const response = await request.get('http://localhost:3000/api/krs/me');
    expect(response.status()).toBe(401);
  });

  test('mengembalikan data KRS setelah login', async ({ page }) => {
    await login(page, 'mahasiswa');
    const result = await apiRequest(page, '/krs/me');
    expect(result.status).toBe(200);
    expect(result.body.success).toBe(true);
  });

  test('mencegah penyimpanan jadwal dengan jam selesai sebelum jam mulai', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/krs');
    const nama = page.getByPlaceholder(/nama mata kuliah|mata kuliah/i);
    if (await nama.count()) {
      await nama.fill('Mata Kuliah Tes Playwright');
      const mulai = page.getByLabel(/Jam mulai/i);
      const selesai = page.getByLabel(/Jam selesai/i);
      await mulai.fill('10:00');
      await selesai.fill('09:00');
      await page.getByRole('button', { name: /Tambah/i }).click();
      await expect(page.getByText(/jam selesai|bentrok|lebih besar/i).first()).toBeVisible();
    }
  });
});
