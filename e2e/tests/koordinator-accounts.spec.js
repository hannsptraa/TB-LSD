import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Kelola akun koordinator', () => {
  test('menampilkan daftar akun', async ({ page }) => {
    await login(page, 'koordinator');
    await page.goto('/koordinator/akun');
    await expect(page.getByRole('heading', { name: 'Manajemen Akun Pengguna' })).toBeVisible();
  });

  test('membuat dan menonaktifkan akun uji tanpa meninggalkan akun aktif', async ({ page }) => {
    await login(page, 'koordinator');
    const suffix = `${Date.now()}`;
    const created = await apiRequest(page, '/users', {
      method: 'POST',
      body: JSON.stringify({
        nomor_induk: `TEST${suffix}`.slice(-20),
        nama: 'Akun Tes Playwright',
        email: `playwright.${suffix}@test.local`,
        role: 'mahasiswa',
        password: 'PasswordTes123!'
      })
    });
    expect(created.status).toBe(201);

    const id = created.body.data.id_user;
    const deactivated = await apiRequest(page, `/users/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status_aktif: 0 })
    });
    expect(deactivated.status).toBe(200);
  });

  test('menolak duplikasi atau role tidak valid', async ({ page }) => {
    await login(page, 'koordinator');
    const result = await apiRequest(page, '/users', {
      method: 'POST',
      body: JSON.stringify({
        nomor_induk: 'TEST-DUPLIKAT',
        nama: '',
        email: null,
        role: 'invalid',
        password: 'PasswordTes123!'
      })
    });
    expect([400, 409]).toContain(result.status);
  });
});
