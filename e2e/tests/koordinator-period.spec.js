import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Masa pendaftaran koordinator', () => {
  test('menampilkan konfigurasi periode aktif', async ({ page }) => {
    await login(page, 'koordinator');
    await page.goto('/koordinator/periode');
    await expect(page.getByRole('heading', { name: /Pengaturan Masa Pendaftaran/i })).toBeVisible();
  });

  test('API periode dapat dibaca koordinator', async ({ page }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/periode-pendaftaran');
    expect(result.status).toBe(200);
  });

  test('API periode publik tetap dapat dibaca tanpa autentikasi', async ({ request }) => {
    const response = await request.get('http://localhost:3000/api/periode-pendaftaran/publik/aktif');
    expect(response.status()).toBe(200);
  });

  test('menolak membuat periode dengan data tidak valid', async ({ page }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/periode-pendaftaran', {
      method: 'POST',
      body: JSON.stringify({
        tahun_ajaran: 'tidak-valid',
        semester: 'Ganjil',
        tanggal_buka: '',
        tanggal_tutup: ''
      })
    });
    expect([400, 409]).toContain(result.status);
  });
});
