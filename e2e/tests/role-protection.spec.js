import { test, expect } from '@playwright/test';
import { login, apiRequest } from './helpers.js';

test.describe('Proteksi role', () => {
  test('mahasiswa tidak dapat membuka route koordinator atau kepala lab', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/koordinator/dasbor');
    await expect(page).not.toHaveURL(/koordinator\/dasbor/);
    await page.goto('/kalab/pemerataan');
    await expect(page).not.toHaveURL(/kalab\/pemerataan/);
    const result = await apiRequest(page, '/users');
    expect(result.status).toBe(403);
  });

  test('koordinator tidak dapat membuka route kepala lab', async ({ page }) => {
    await login(page, 'koordinator');
    await page.goto('/kalab/pemerataan');
    await expect(page).not.toHaveURL(/kalab\/pemerataan/);
  });

  test('kepala lab tidak dapat membuka route mutasi koordinator', async ({ page }) => {
    await login(page, 'kepala_lab');
    await page.goto('/koordinator/master');
    await expect(page).not.toHaveURL(/koordinator\/master/);
    const result = await apiRequest(page, '/master');
    expect(result.status).toBe(403);
  });
});
