import { test, expect } from '@playwright/test';
import { login, logout, requireCredential } from './helpers.js';

test.describe('Autentikasi', () => {
  test('login berhasil untuk setiap role', async ({ page }) => {
    for (const role of ['mahasiswa', 'koordinator', 'kepala_lab']) {
      await login(page, role);
      await logout(page);
    }
  });

  test('login gagal untuk password salah', async ({ page }) => {
    const { identifier } = requireCredential('mahasiswa');
    await page.goto('/login');
    await page.getByLabel('Email atau NIM / NIP').fill(identifier);
    await page.getByLabel('Password', { exact: true }).fill('password-salah-xyz');
    await page.getByRole('button', { name: 'Masuk' }).click();
    await expect(page.getByText(/salah|gagal|identitas/i).first()).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('halaman terlindungi memerlukan sesi', async ({ page }) => {
    await page.goto('/mahasiswa/beranda');
    await expect(page).toHaveURL(/\/login$/);
  });
});
