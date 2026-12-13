import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Master shift dan laboratorium', () => {
  test('menampilkan halaman master untuk koordinator', async ({ page }) => {
    await login(page, 'koordinator');
    await page.goto('/koordinator/master');
    await expect(page.getByText(/Master|Mata Praktikum|Ruang Laboratorium/i).first()).toBeVisible();
  });

  test('data master dapat dibaca dan mutasi tanpa login ditolak', async ({ page, request }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/master');
    expect(result.status).toBe(200);
    expect(result.body.success).toBe(true);

    const unauthorized = await request.post('http://localhost:3000/api/master/mata-praktikum', {
      data: { kode_mp: 'TEST', nama_mp: 'Tes Playwright' }
    });
    expect(unauthorized.status()).toBe(401);
  });

  test('menolak input mata praktikum tidak valid', async ({ page }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/master/mata-praktikum', {
      method: 'POST',
      body: JSON.stringify({ kode_mp: '', nama_mp: '' })
    });
    expect([400, 409]).toContain(result.status);
  });
});
