# JadwalPrak

Sistem pendaftaran jadwal praktikum dengan frontend React/Vite, backend Express, dan MySQL.

## Prasyarat

- Node.js 20 atau lebih baru
- MySQL 8
- Browser Chromium untuk tes Playwright

## Konfigurasi environment

Salin `backend/.env.example` menjadi `backend/.env`, lalu isi sesuai instalasi lokal. Salin juga `frontend/.env.example` menjadi `frontend/.env` dan sesuaikan alamat API bila perlu. Jangan commit file `.env`.

| Variabel | Kegunaan |
|---|---|
| `PORT` | Port backend; default aplikasi 3000 |
| `DB_HOST` | Host MySQL lokal |
| `DB_PORT` | Port MySQL lokal |
| `DB_USER` | Pengguna MySQL |
| `DB_PASSWORD` | Password pengguna MySQL |
| `DB_NAME` | Database aplikasi; untuk setup lokal gunakan `jadwal_prak` |
| `JWT_SECRET` | Secret lokal untuk penandatanganan JWT; gunakan nilai acak yang kuat |
| `JWT_EXPIRES_IN` | Masa berlaku token JWT |
| `VITE_API_BASE_URL` | URL dasar API frontend, misalnya `http://localhost:3000/api` |

Frontend membaca URL API dari `VITE_API_BASE_URL`; nilai lokal bawaan juga `http://localhost:3000/api`.

## Membuat dan mengimpor database lokal

Buat database lokal dengan nama `jadwal_prak` menggunakan MySQL atau phpMyAdmin.

Untuk impor lewat phpMyAdmin:

1. Pilih database `jadwal_prak`.
2. Buka tab **Import**.
3. Pilih `database/jadwalprak.sql`, lalu jalankan impor.

`database/schema.sql` memilih database bernama `jadwalprak`; jangan jalankan langsung untuk database lokal `jadwal_prak`. Dump utama `database/jadwalprak.sql` dapat diimpor setelah memilih `jadwal_prak`.

`database/sample_data.sql` tidak memilih database. Jalankan hanya setelah memilih database pengembangan kosong yang memang akan diisi contoh. Seed memasukkan contoh tanpa `UPDATE`, `DELETE`, atau operasi upsert; jika ID bentrok, impor akan gagal alih-alih menimpa data yang ada. Jangan jalankan seed pada database yang berisi data penting.

Setelah dump utama selesai diimpor, pilih `jadwal_prak` lalu jalankan migrasi secara berurutan:

1. `database/migrations/0001_create_auth_sessions.sql` menambahkan penyimpanan sesi JWT agar logout dapat mencabut token di backend. Token yang diterbitkan sebelum migrasi perlu login ulang.
2. `database/migrations/0002_create_login_audit_logs.sql` menambahkan tabel terpisah untuk mencatat percobaan login berhasil dan gagal. Data yang dicatat meliputi identitas yang dicoba, pengguna (jika diketahui), alamat IP, status, alasan, dan waktu; password maupun token tidak disimpan.

Login gagal dibatasi hingga lima percobaan per pasangan IP dan identitas dalam jendela 15 menit. Limiter saat ini menggunakan memori proses lokal: hitungan direset saat backend dimulai ulang dan tidak dibagikan antar-instance backend.

Dashboard koordinator mengambil aktivitas operasional dari `GET /api/audit-logs/recent?limit=6`. Endpoint ini memerlukan Bearer token role `koordinator`; `limit` menerima bilangan bulat 1–20. Riwayat autentikasi tersimpan terpisah di tabel `login_audit_logs` dan tidak dicampur ke endpoint operasional tersebut.

## Menjalankan aplikasi

Jalankan backend dari terminal pertama:

```powershell
cd backend
npm install
npm run dev
```

Jalankan frontend dari terminal kedua:

```powershell
cd frontend
npm install
npm run dev
```

Buka `http://localhost:5173`. Backend menyediakan pemeriksaan kesehatan di `http://localhost:3000/api/health` dan `http://localhost:3000/api/health/database`.

## Tes backend

Tes backend menggunakan `node:test` dan MySQL. Tes secara eksplisit mengunci `DB_NAME` ke `jadwal_prak_test`, membuat database itu bila belum ada, dan tidak mengimpor file SQL. Tes tidak menghapus database, tabel, atau data yang sudah ada; hanya baris fixture tes yang dibuatnya yang dibersihkan. Akun MySQL yang dipakai perlu izin untuk membuat database tersebut; atau buat database `jadwal_prak_test` terlebih dahulu.

```powershell
cd backend
npm test
```

Tes memastikan migrasi sesi dan audit login serta tabel fixture hanya diterapkan ke `jadwal_prak_test`; fixture pengguna dibuat unik dan dibersihkan setelah tes. Tidak ada SQL project yang diimpor. Database aplikasi `jadwal_prak` tidak dipakai oleh tes backend.

GitHub Actions menjalankan tes backend pada layanan MySQL khusus dan membangun frontend pada setiap push atau pull request.

## Tes E2E Playwright

Tes browser yang sudah ada berada di `e2e/tests`. Siapkan kredensial tes melalui environment variable berikut tanpa menaruh password dalam source control:

- `MAHASISWA_TEST_IDENTIFIER`, `MAHASISWA_TEST_PASSWORD`
- `KOORDINATOR_TEST_IDENTIFIER`, `KOORDINATOR_TEST_PASSWORD`
- `KEPALA_LAB_TEST_IDENTIFIER`, `KEPALA_LAB_TEST_PASSWORD`

Pastikan frontend dan backend berjalan, lalu:

```powershell
cd e2e
npm install
npx playwright install chromium
npm test
```

Suite E2E berinteraksi dengan database yang dikonfigurasi untuk backend yang sedang berjalan. Jalankan pada lingkungan/data uji yang sesuai.
