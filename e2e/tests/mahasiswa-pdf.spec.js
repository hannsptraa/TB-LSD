import { test, expect } from '@playwright/test';
import { login } from './helpers.js';

test.describe('PDF mahasiswa', () => {
  test('menampilkan halaman jadwal dan bukti PDF', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/jadwal');
    await expect(page.getByText(/Jadwal|Bukti|PDF/i).first()).toBeVisible();
  });

  test('download PDF mengembalikan file bila tersedia', async ({ page }) => {
    await login(page, 'mahasiswa');
    await page.goto('/mahasiswa/jadwal');
    const downloadButton = page.getByRole('button', { name: /PDF|Cetak|Unduh|Download/i });
    if (await downloadButton.count()) {
      const downloadPromise = page.waitForEvent('download');
      await downloadButton.first().click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
    }
  });
});
