import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Portal kepala lab', () => {
  test('menampilkan rekap pemerataan shift', async ({ page }) => {
    await login(page, 'kepala_lab');
    await page.goto('/kalab/pemerataan');
    await expect(page.getByRole('heading', { name: /Rekap Pemerataan/i })).toBeVisible();
  });

  test('menampilkan daftar peserta final', async ({ page }) => {
    await login(page, 'kepala_lab');
    await page.goto('/kalab/peserta');
    await expect(page.getByText(/Daftar Peserta|Peserta/i).first()).toBeVisible();
  });

  test('API laporan hanya dapat dibaca oleh kepala lab', async ({ page }) => {
    await login(page, 'kepala_lab');
    const rekap = await apiRequest(page, '/laporan/pemerataan-shift');
    expect(rekap.status).toBe(200);
  });

  test('mahasiswa tidak dapat mengakses laporan kepala lab', async ({ page }) => {
    await login(page, 'mahasiswa');
    const rekap = await apiRequest(page, '/laporan/pemerataan-shift');
    expect(rekap.status).toBe(403);
  });

  test('endpoint PDF daftar peserta menolak id shift tidak valid', async ({ page }) => {
    await login(page, 'kepala_lab');
    const response = await page.evaluate(async () => {
      const token = localStorage.getItem('jadwalprak_token');
      const result = await fetch('http://localhost:3000/api/laporan/shift/999999/pdf', {
        headers: { Authorization: `Bearer ${token}` }
      });
      return { status: result.status, type: result.headers.get('content-type') };
    });
    expect([404, 400, 409]).toContain(response.status);
  });
});
