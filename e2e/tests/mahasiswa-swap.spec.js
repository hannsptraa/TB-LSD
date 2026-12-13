import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Tukar shift mahasiswa', () => {
  test('menampilkan halaman pengajuan tukar shift', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/tukar');
    await expect(page.getByText(/tukar shift|pertukaran shift/i).first()).toBeVisible();
  });

  test('membaca data tukar shift dari API', async ({ page }) => {
    await login(page, 'mahasiswa');
    const result = await apiRequest(page, '/tukar-shift/me');
    expect(result.status).toBe(200);
    expect(result.body.success).toBe(true);
  });

  test('menolak pengajuan tukar shift tanpa autentikasi', async ({ request }) => {
    const response = await request.post('http://localhost:3000/api/tukar-shift/me', {
      data: { id_pendaftaran: 1, id_shift_tujuan: 1, alasan: 'tes' }
    });
    expect(response.status()).toBe(401);
  });
});
