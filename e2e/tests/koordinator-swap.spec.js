import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Persetujuan tukar shift', () => {
  test('menampilkan daftar pengajuan tukar shift', async ({ page }) => {
    await login(page, 'koordinator');
    await page.goto('/koordinator/tukar-shift');
    await expect(page.getByRole('heading', { name: /Persetujuan Pertukaran Shift/i })).toBeVisible();
  });

  test('API koordinator mengembalikan daftar pengajuan', async ({ page }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/tukar-shift/koordinator');
    expect(result.status).toBe(200);
  });

  test('mahasiswa tidak dapat mengambil daftar pengajuan koordinator', async ({ page }) => {
    await login(page, 'mahasiswa');
    const result = await apiRequest(page, '/tukar-shift/koordinator');
    expect(result.status).toBe(403);
  });

  test('menolak keputusan tukar shift dengan id tidak valid', async ({ page }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/tukar-shift/koordinator/999999', {
      method: 'PATCH',
      body: JSON.stringify({ approve: false, catatan_keputusan: 'Tes data tidak ditemukan' })
    });
    expect([404, 409]).toContain(result.status);
  });
});
