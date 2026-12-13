# Laporan Testing JadwalPrak

Tanggal: 13 Desember 2026
Tool: Playwright (Chromium), database MySQL lokal

## Hasil
- Total: 48 tes
- Run penuh: 47 lulus, 1 timeout (login semua role)
- Run ulang auth-login: 3 dari 3 lulus

## Bug yang diperbaiki
- Kepala lab tidak bisa login memakai email.
  Penyebab: query login hanya memeriksa NIP untuk role tersebut.

## Belum terlihat diuji
- Daftar shift sampai berhasil
- Shift penuh
- Jadwal bentrok
- Persetujuan tukar shift sampai jadwal berubah
