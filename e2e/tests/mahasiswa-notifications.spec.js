import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Notifikasi dan riwayat mahasiswa', () => {
  test('menampilkan notifikasi dan riwayat', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/riwayat');
    await expect(page.getByText(/Riwayat|Notifikasi/i).first()).toBeVisible();
  });

  test('API notifikasi mengembalikan struktur yang valid', async ({ page }) => {
    await login(page, 'mahasiswa');
    const result = await apiRequest(page, '/notifikasi/me');
    expect(result.status).toBe(200);
    expect(result.body.data).toHaveProperty('notifications');
    expect(result.body.data).toHaveProperty('unreadCount');
  });

  test('API riwayat menolak request tanpa autentikasi', async ({ request }) => {
    const response = await request.get('http://localhost:3000/api/notifikasi/riwayat/me');
    expect(response.status()).toBe(401);
  });
});
