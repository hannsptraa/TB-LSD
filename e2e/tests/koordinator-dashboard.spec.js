import { test, expect } from '@playwright/test';
import { login } from './helpers.js';

test.describe('Dashboard koordinator', () => {
  test('menampilkan ringkasan operasional', async ({ page }) => {
    await login(page, 'koordinator');
    await page.goto('/koordinator/dasbor');
    await expect(page.getByRole('heading', { name: /Dasbor Operasional/i })).toBeVisible();
  });

  test('menu koordinator dapat dibuka', async ({ page }) => {
    await login(page, 'koordinator');
    for (const label of ['Verifikasi KRS', 'Persetujuan Tukar Shift', 'Masa Pendaftaran', 'Master Shift & Lab', 'Kelola Akun']) {
      await page.getByRole('link', { name: label }).click();
      await expect(page.locator('body')).not.toBeEmpty();
    }
  });
});
