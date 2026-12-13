import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Pemilihan shift mahasiswa', () => {
  test('menampilkan halaman pemilihan shift', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/shift');
    await expect(page.getByText(/pemilihan shift|shift praktikum/i).first()).toBeVisible();
  });

  test('membaca data pendaftaran dan menolak mutasi tanpa token', async ({ page, request }) => {
    await login(page, 'mahasiswa');
    const result = await apiRequest(page, '/pendaftaran-shift/me');
    expect(result.status).toBe(200);

    const unauthorized = await request.post('http://localhost:3000/api/pendaftaran-shift/me', {
      data: { id_krs_praktikum: 1, id_shift: 1 }
    });
    expect(unauthorized.status()).toBe(401);
  });

  test('menolak pendaftaran dengan id shift tidak valid', async ({ page }) => {
    await login(page, 'mahasiswa');
    const result = await apiRequest(page, '/pendaftaran-shift/me', {
      method: 'POST',
      body: JSON.stringify({ id_krs_praktikum: 999999, id_shift: 999999 })
    });
    expect([400, 404, 409]).toContain(result.status);
  });
});
