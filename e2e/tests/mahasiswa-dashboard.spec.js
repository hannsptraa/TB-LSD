import { test, expect } from '@playwright/test';
import { login } from './helpers.js';

test.describe('Dashboard mahasiswa', () => {
  test('menampilkan beranda mahasiswa', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/beranda');
    await expect(page.getByText(/Halo|Beranda/i).first()).toBeVisible();
  });

  test('seluruh menu mahasiswa dapat dibuka', async ({ page }) => {
    await login(page, 'mahasiswa');
    for (const label of ['Data KRS Saya', 'Pemilihan Shift', 'Jadwal & Bukti PDF', 'Tukar Shift', 'Riwayat & Notifikasi']) {
      await page.getByRole('link', { name: label }).first().click();
      await expect(page.locator('body')).not.toBeEmpty();
    }
  });
});
