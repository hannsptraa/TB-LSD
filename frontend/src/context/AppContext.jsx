import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const STORAGE_KEY = 'jadwalprak_state_v2';

// Exact initial dataset synchronized with database/sample_data.sql (12 tables)
const INITIAL_DB = {
  users: [
    { id_user: 1, nomor_induk: '2211521001', nama: 'Rizky Pratama', email: 'koordinator@jadwalprak.ac.id', password: 'password123', role: 'koordinator', status_aktif: 1 },
    { id_user: 2, nomor_induk: '1985041201', nama: 'Dr. Hendra Wijaya, M.Kom', email: 'kalab@jadwalprak.ac.id', password: 'password123', role: 'kepala_lab', status_aktif: 1 },
    { id_user: 3, nomor_induk: '2411521001', nama: 'Aulia Rahma', email: 'aulia.rahma@example.com', password: 'password123', role: 'mahasiswa', status_aktif: 1 },
    { id_user: 4, nomor_induk: '2411521002', nama: 'Budi Santoso', email: 'budi.santoso@example.com', password: 'password123', role: 'mahasiswa', status_aktif: 1 },
    { id_user: 5, nomor_induk: '2411521003', nama: 'Citra Lestari', email: 'citra.lestari@example.com', password: 'password123', role: 'mahasiswa', status_aktif: 1 },
    { id_user: 6, nomor_induk: '2411521004', nama: 'Dedi Kurniawan', email: 'dedi.kurniawan@example.com', password: 'password123', role: 'mahasiswa', status_aktif: 1 },
    { id_user: 7, nomor_induk: '2411521005', nama: 'Eka Putri', email: 'eka.putri@example.com', password: 'password123', role: 'mahasiswa', status_aktif: 1 },
    { id_user: 8, nomor_induk: '2411521006', nama: 'Fajar Nugroho', email: 'fajar.nugroho@example.com', password: 'password123', role: 'mahasiswa', status_aktif: 1 }
  ],
  periode_pendaftaran: [
    { id_periode: 1, tahun_ajaran: '2025/2026', semester: 'Genap', tanggal_buka: '2026-02-02T08:00', tanggal_tutup: '2026-02-09T23:59', mode_override: 'otomatis', is_aktif: 0 },
    { id_periode: 2, tahun_ajaran: '2026/2027', semester: 'Ganjil', tanggal_buka: '2026-12-07T08:00', tanggal_tutup: '2026-12-14T23:59', mode_override: 'otomatis', is_aktif: 1 }
  ],
  mata_praktikum: [
    { id_mp: 1, kode_mp: 'PBD', nama_mp: 'Praktikum Basis Data' },
    { id_mp: 2, kode_mp: 'PWEB', nama_mp: 'Praktikum Pemrograman Web' },
    { id_mp: 3, kode_mp: 'PJAR', nama_mp: 'Praktikum Jaringan Komputer' }
  ],
  ruang_lab: [
    { id_ruang: 1, nama_ruang: 'Lab Komputer 1', kapasitas_kursi: 30 },
    { id_ruang: 2, nama_ruang: 'Lab Komputer 2', kapasitas_kursi: 24 },
    { id_ruang: 3, nama_ruang: 'Lab Jaringan', kapasitas_kursi: 20 }
  ],
  shift_praktikum: [
    { id_shift: 1, id_periode: 2, id_mp: 1, id_ruang: 1, hari: 'Senin', jam_mulai: '08:00', jam_selesai: '10:00', kuota: 3 },
    { id_shift: 2, id_periode: 2, id_mp: 1, id_ruang: 1, hari: 'Selasa', jam_mulai: '13:00', jam_selesai: '15:00', kuota: 3 },
    { id_shift: 3, id_periode: 2, id_mp: 1, id_ruang: 1, hari: 'Kamis', jam_mulai: '08:00', jam_selesai: '10:00', kuota: 2 },
    { id_shift: 4, id_periode: 2, id_mp: 2, id_ruang: 2, hari: 'Selasa', jam_mulai: '08:00', jam_selesai: '10:00', kuota: 3 },
    { id_shift: 5, id_periode: 2, id_mp: 2, id_ruang: 2, hari: 'Rabu', jam_mulai: '08:00', jam_selesai: '10:00', kuota: 3 },
    { id_shift: 6, id_periode: 2, id_mp: 2, id_ruang: 2, hari: 'Jumat', jam_mulai: '13:30', jam_selesai: '15:30', kuota: 3 },
    { id_shift: 7, id_periode: 2, id_mp: 3, id_ruang: 3, hari: 'Rabu', jam_mulai: '13:00', jam_selesai: '15:00', kuota: 3 },
    { id_shift: 8, id_periode: 2, id_mp: 3, id_ruang: 3, hari: 'Kamis', jam_mulai: '13:00', jam_selesai: '15:00', kuota: 3 }
  ],
  krs_semester: [
    { id_krs: 1, id_user: 3, id_periode: 2, status: 'terverifikasi', catatan_verifikasi: null, created_at: '2026-12-07 08:15' },
    { id_krs: 2, id_user: 4, id_periode: 2, status: 'terverifikasi', catatan_verifikasi: null, created_at: '2026-12-07 08:20' },
    { id_krs: 3, id_user: 5, id_periode: 2, status: 'terverifikasi', catatan_verifikasi: null, created_at: '2026-12-07 08:25' },
    { id_krs: 4, id_user: 6, id_periode: 2, status: 'terverifikasi', catatan_verifikasi: null, created_at: '2026-12-07 08:30' },
    { id_krs: 5, id_user: 7, id_periode: 2, status: 'menunggu_verifikasi', catatan_verifikasi: null, created_at: '2026-12-08 10:00' },
    { id_krs: 6, id_user: 8, id_periode: 2, status: 'ditolak', catatan_verifikasi: 'Mata praktikum PJAR belum sesuai daftar kelas akademik, mohon perbaiki KRS.', created_at: '2026-12-07 08:40' }
  ],
  krs_praktikum: [
    { id_krs_praktikum: 1, id_krs: 1, id_mp: 1 },
    { id_krs_praktikum: 2, id_krs: 1, id_mp: 2 },
    { id_krs_praktikum: 3, id_krs: 2, id_mp: 1 },
    { id_krs_praktikum: 4, id_krs: 2, id_mp: 3 },
    { id_krs_praktikum: 5, id_krs: 3, id_mp: 1 },
    { id_krs_praktikum: 6, id_krs: 4, id_mp: 1 },
    { id_krs_praktikum: 7, id_krs: 4, id_mp: 2 },
    { id_krs_praktikum: 8, id_krs: 5, id_mp: 2 },
    { id_krs_praktikum: 9, id_krs: 6, id_mp: 3 }
  ],
  jadwal_kuliah_krs: [
    { id_jadwal: 1, id_krs: 1, nama_mata_kuliah: 'Sistem Operasi', hari: 'Senin', jam_mulai: '08:00', jam_selesai: '09:40' },
    { id_jadwal: 2, id_krs: 1, nama_mata_kuliah: 'Statistika Probabilitas', hari: 'Selasa', jam_mulai: '09:00', jam_selesai: '10:40' },
    { id_jadwal: 3, id_krs: 1, nama_mata_kuliah: 'Etika Profesi TI', hari: 'Rabu', jam_mulai: '13:00', jam_selesai: '14:40' },
    { id_jadwal: 4, id_krs: 2, nama_mata_kuliah: 'Analisis & Perancangan Sistem', hari: 'Senin', jam_mulai: '13:00', jam_selesai: '15:30' },
    { id_jadwal: 5, id_krs: 2, nama_mata_kuliah: 'Kecerdasan Buatan', hari: 'Jumat', jam_mulai: '08:00', jam_selesai: '10:30' },
    { id_jadwal: 6, id_krs: 3, nama_mata_kuliah: 'Rekayasa Perangkat Lunak', hari: 'Rabu', jam_mulai: '08:00', jam_selesai: '10:30' },
    { id_jadwal: 7, id_krs: 3, nama_mata_kuliah: 'Manajemen Proyek TI', hari: 'Kamis', jam_mulai: '08:00', jam_selesai: '09:40' },
    { id_jadwal: 8, id_krs: 4, nama_mata_kuliah: 'Pemrograman Berorientasi Objek', hari: 'Rabu', jam_mulai: '08:30', jam_selesai: '10:10' },
    { id_jadwal: 9, id_krs: 4, nama_mata_kuliah: 'Matematika Diskrit', hari: 'Senin', jam_mulai: '13:00', jam_selesai: '14:40' },
    { id_jadwal: 10, id_krs: 5, nama_mata_kuliah: 'Sistem Operasi', hari: 'Senin', jam_mulai: '08:00', jam_selesai: '09:40' },
    { id_jadwal: 11, id_krs: 6, nama_mata_kuliah: 'Arsitektur Komputer', hari: 'Selasa', jam_mulai: '10:00', jam_selesai: '11:40' }
  ],
  pendaftaran_shift: [
    { id_pendaftaran: 1, id_krs_praktikum: 1, id_shift: 2, created_at: '2026-12-07 09:30' },
    { id_pendaftaran: 2, id_krs_praktikum: 2, id_shift: 5, created_at: '2026-12-07 09:32' },
    { id_pendaftaran: 3, id_krs_praktikum: 3, id_shift: 3, created_at: '2026-12-07 09:40' },
    { id_pendaftaran: 4, id_krs_praktikum: 4, id_shift: 7, created_at: '2026-12-07 09:42' },
    { id_pendaftaran: 5, id_krs_praktikum: 5, id_shift: 1, created_at: '2026-12-07 09:50' },
    { id_pendaftaran: 6, id_krs_praktikum: 6, id_shift: 3, created_at: '2026-12-07 10:00' }
  ],
  pengajuan_tukar_shift: [
    { id_pengajuan: 1, id_pendaftaran: 2, id_shift_asal: 5, id_shift_tujuan: 6, alasan: 'Ada jadwal kuliah pengganti tambahan pada Rabu pagi', status: 'menunggu', catatan_keputusan: null, created_at: '2026-12-08 11:00' },
    { id_pengajuan: 2, id_pendaftaran: 5, id_shift_asal: 2, id_shift_tujuan: 1, alasan: 'Jadwal bimbingan akademik rutin dipindah ke Selasa siang', status: 'disetujui', catatan_keputusan: 'Disetujui, kuota Shift 1 masih tersedia dan bebas bentrok KRS.', created_at: '2026-12-07 13:00' },
    { id_pengajuan: 3, id_pendaftaran: 4, id_shift_asal: 7, id_shift_tujuan: 8, alasan: 'Ingin satu jadwal shift bersama teman satu kos', status: 'ditolak', catatan_keputusan: 'Ditolak, pertukaran shift hanya untuk alasan akademik atau perubahan jadwal resmi.', created_at: '2026-12-07 15:00' }
  ],
  notifikasi: [
    { id_notifikasi: 1, id_user: 3, pesan: 'KRS semester Ganjil 2026/2027 Anda telah Terverifikasi. Silakan pilih rekomendasi shift.', status_baca: 'sudah_dibaca', created_at: '2026-12-07 09:00' },
    { id_notifikasi: 2, id_user: 6, pesan: 'KRS semester Ganjil 2026/2027 Anda telah Terverifikasi. Silakan pilih rekomendasi shift.', status_baca: 'sudah_dibaca', created_at: '2026-12-07 09:15' },
    { id_notifikasi: 3, id_user: 8, pesan: 'KRS Anda Ditolak: Mata praktikum PJAR belum sesuai daftar kelas akademik, mohon perbaiki.', status_baca: 'belum_dibaca', created_at: '2026-12-07 09:25' },
    { id_notifikasi: 4, id_user: 3, pesan: 'Pendaftaran Praktikum Basis Data pada Shift Selasa 13:00–15:00 berhasil tercatat.', status_baca: 'belum_dibaca', created_at: '2026-12-07 09:30' },
    { id_notifikasi: 5, id_user: 5, pesan: 'Pengajuan tukar shift PBD ke Senin 08:00–10:00 telah Disetujui oleh Koordinator Asisten.', status_baca: 'belum_dibaca', created_at: '2026-12-07 14:20' },
    { id_notifikasi: 6, id_user: 4, pesan: 'Pengajuan tukar shift PJAR Ditolak: pertukaran hanya untuk alasan akademik resmi.', status_baca: 'belum_dibaca', created_at: '2026-12-07 16:10' }
  ],
  audit_logs: [
    { id_log: 1, id_user: 1, aksi: 'ATUR_PERIODE', entitas: 'periode_pendaftaran', keterangan: 'Mengaktifkan periode Ganjil 2026/2027 (mode otomatis)', created_at: '2026-12-06 10:00' },
    { id_log: 2, id_user: 1, aksi: 'VERIFIKASI_KRS', entitas: 'krs_semester', keterangan: 'Menetapkan status KRS Aulia Rahma menjadi terverifikasi', created_at: '2026-12-07 09:00' },
    { id_log: 3, id_user: 1, aksi: 'TOLAK_KRS', entitas: 'krs_semester', keterangan: 'Menolak KRS Fajar Nugroho disertai catatan revisi', created_at: '2026-12-07 09:25' },
    { id_log: 4, id_user: 3, aksi: 'DAFTAR_SHIFT', entitas: 'pendaftaran_shift', keterangan: 'Mahasiswa Aulia Rahma mendaftar PBD pada Shift 2', created_at: '2026-12-07 09:30' },
    { id_log: 5, id_user: 1, aksi: 'SETUJUI_TUKAR_SHIFT', entitas: 'pengajuan_tukar_shift', keterangan: 'Menyetujui tukar shift Citra Lestari dari Shift 2 ke Shift 1', created_at: '2026-12-07 14:20' },
    { id_log: 6, id_user: 1, aksi: 'TOLAK_TUKAR_SHIFT', entitas: 'pengajuan_tukar_shift', keterangan: 'Menolak tukar shift Budi Santoso disertai catatan alasan penolakan', created_at: '2026-12-07 16:10' }
  ]
};

function nowStamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isTimeOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && aEnd > bStart;
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [db, setDb] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {
      // ignore storage errors
    }
    return INITIAL_DB;
  });

  const [currentUserId, setCurrentUserId] = useState(() => {
    try {
      const uid = localStorage.getItem('jadwalprak_uid');
      return uid ? Number(uid) : null;
    } catch {
      return null;
    }
  });

  const [authUser, setAuthUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('jadwalprak_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore
    }
  }, [db]);

  useEffect(() => {
    try {
      if (currentUserId) localStorage.setItem('jadwalprak_uid', String(currentUserId));
      else localStorage.removeItem('jadwalprak_uid');
    } catch {
      // ignore
    }
  }, [currentUserId]);

  const currentUser = authUser;

  const activePeriod = useMemo(
    () => db.periode_pendaftaran.find((p) => p.is_aktif === 1) || db.periode_pendaftaran[0],
    [db.periode_pendaftaran]
  );

  const isPeriodOpen = useMemo(() => {
    if (!activePeriod) return false;
    if (activePeriod.mode_override === 'buka_manual') return true;
    if (activePeriod.mode_override === 'tutup_manual') return false;
    const now = new Date();
    const buka = new Date(activePeriod.tanggal_buka);
    const tutup = new Date(activePeriod.tanggal_tutup);
    return now >= buka && now <= tutup;
  }, [activePeriod]);

  // Real-time VIEW v_kuota_shift equivalent
  const shiftsWithQuota = useMemo(() => {
    return db.shift_praktikum.map((s) => {
      const mp = db.mata_praktikum.find((m) => m.id_mp === s.id_mp);
      const rg = db.ruang_lab.find((r) => r.id_ruang === s.id_ruang);
      const terisi = db.pendaftaran_shift.filter((p) => p.id_shift === s.id_shift).length;
      const sisa_kuota = Math.max(0, s.kuota - terisi);
      return {
        ...s,
        kode_mp: mp?.kode_mp || '',
        nama_mp: mp?.nama_mp || '',
        nama_ruang: rg?.nama_ruang || '',
        kapasitas_kursi: rg?.kapasitas_kursi || s.kuota,
        terisi,
        sisa_kuota,
        status_shift: sisa_kuota > 0 ? 'Tersedia' : 'Penuh'
      };
    });
  }, [db.shift_praktikum, db.mata_praktikum, db.ruang_lab, db.pendaftaran_shift]);

  // Auth Actions (UC-01)

  // Login menggunakan Express API
  const login = async (identifier, password) => {

    if (!identifier.trim() || !password) {
      return {
        ok: false,
        error: 'Email/NIM/NIP dan password wajib diisi.'
      };
    }

    try {

      const response = await fetch(
        'http://localhost:3000/api/auth/login',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            identifier: identifier.trim(),
            password
          })
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        return {
          ok: false,
          error: result.message || 'Login gagal.'
        };
      }

      // Ambil data dari respons Express
      const { token, user } = result.data;

      // Perbarui state aplikasi
      setCurrentUserId(user.id_user);
      setAuthUser(user);

      // Simpan sesi login
      localStorage.setItem(
        'jadwalprak_uid',
        String(user.id_user)
      );

      localStorage.setItem(
        'jadwalprak_token',
        token
      );

      localStorage.setItem(
        'jadwalprak_user',
        JSON.stringify(user)
      );

      return {
        ok: true,
        user
      };

    } catch (error) {

      console.error('Login Error:', error);

      return {
        ok: false,
        error: 'Tidak dapat terhubung ke server JadwalPrak.'
      };

    }
  };


  // Logout pengguna
  const logout = () => {

    setCurrentUserId(null);
    setAuthUser(null);

    localStorage.removeItem('jadwalprak_uid');
    localStorage.removeItem('jadwalprak_token');
    localStorage.removeItem('jadwalprak_user');

  };

  // Reset data demo
  const resetDemo = () => {
    localStorage.removeItem(STORAGE_KEY);
    setDb(INITIAL_DB);
  };

  // Mahasiswa: Submit / Update Manual KRS (UC-12)
  const submitKrs = (userId, selectedMpIds, kuliahRows) => {
    if (!selectedMpIds.length) {
      return { ok: false, error: 'Pilih minimal 1 mata praktikum.' };
    }
    if (!kuliahRows.length) {
      return { ok: false, error: 'Masukkan minimal 1 jadwal kuliah reguler.' };
    }
    setDb((prev) => {
      const existing = prev.krs_semester.find(
        (k) => k.id_user === userId && k.id_periode === activePeriod.id_periode
      );
      const id_krs = existing
        ? existing.id_krs
        : Math.max(0, ...prev.krs_semester.map((k) => k.id_krs)) + 1;

      const updatedKrs = existing
        ? prev.krs_semester.map((k) =>
          k.id_krs === id_krs
            ? { ...k, status: 'menunggu_verifikasi', catatan_verifikasi: null, created_at: nowStamp() }
            : k
        )
        : [
          ...prev.krs_semester,
          {
            id_krs,
            id_user: userId,
            id_periode: activePeriod.id_periode,
            status: 'menunggu_verifikasi',
            catatan_verifikasi: null,
            created_at: nowStamp()
          }
        ];

      const existingKrsMp = prev.krs_praktikum.filter((x) => x.id_krs === id_krs);
      let nextKrsMpId = Math.max(0, ...prev.krs_praktikum.map((x) => x.id_krs_praktikum)) + 1;
      const otherKrsMp = prev.krs_praktikum.filter((x) => x.id_krs !== id_krs);
      const updatedUserKrsMp = selectedMpIds.map((id_mp) => {
        const kept = existingKrsMp.find((x) => x.id_mp === id_mp);
        if (kept) return kept;
        return {
          id_krs_praktikum: nextKrsMpId++,
          id_krs,
          id_mp
        };
      });

      let nextJadwalId = Math.max(0, ...prev.jadwal_kuliah_krs.map((x) => x.id_jadwal)) + 1;
      const filteredJadwal = prev.jadwal_kuliah_krs.filter((x) => x.id_krs !== id_krs);
      const addedJadwal = kuliahRows.map((r) => ({
        id_jadwal: nextJadwalId++,
        id_krs,
        nama_mata_kuliah: r.nama_mata_kuliah,
        hari: r.hari,
        jam_mulai: r.jam_mulai,
        jam_selesai: r.jam_selesai
      }));

      const nextLogId = Math.max(0, ...prev.audit_logs.map((l) => l.id_log)) + 1;
      const userObj = prev.users.find((u) => u.id_user === userId);

      return {
        ...prev,
        krs_semester: updatedKrs,
        krs_praktikum: [...otherKrsMp, ...updatedUserKrsMp],
        jadwal_kuliah_krs: [...filteredJadwal, ...addedJadwal],
        audit_logs: [
          {
            id_log: nextLogId,
            id_user: userId,
            aksi: 'KIRIM_KRS',
            entitas: 'krs_semester',
            keterangan: `${userObj?.nama || 'Mahasiswa'} mengirim/memperbarui data KRS untuk verifikasi`,
            created_at: nowStamp()
          },
          ...prev.audit_logs
        ]
      };
    });
    return { ok: true };
  };

  // Mahasiswa: Register Shift (UC-04, BR-01, BR-02, NFR-02)
  const registerShift = (id_krs_praktikum, id_shift) => {
    if (!isPeriodOpen) {
      return { ok: false, error: 'Masa pendaftaran praktikum sedang ditutup.' };
    }
    const krsMp = db.krs_praktikum.find((kp) => kp.id_krs_praktikum === id_krs_praktikum);
    const krs = db.krs_semester.find((k) => k.id_krs === krsMp?.id_krs);
    if (!krs || krs.status !== 'terverifikasi') {
      return { ok: false, error: 'KRS harus berstatus terverifikasi sebelum memilih shift.' };
    }
    const shift = shiftsWithQuota.find((s) => s.id_shift === id_shift);
    if (!shift || shift.sisa_kuota <= 0) {
      return { ok: false, error: 'Kuota shift sudah penuh.' };
    }
    const already = db.pendaftaran_shift.find((p) => p.id_krs_praktikum === id_krs_praktikum);
    if (already) {
      return { ok: false, error: 'Anda sudah terdaftar pada shift untuk mata praktikum ini.' };
    }

    // Check overlap with jadwal_kuliah_krs
    const kuliah = db.jadwal_kuliah_krs.filter((j) => j.id_krs === krs.id_krs);
    const kuliahClash = kuliah.find(
      (j) => j.hari === shift.hari && isTimeOverlap(shift.jam_mulai, shift.jam_selesai, j.jam_mulai, j.jam_selesai)
    );
    if (kuliahClash) {
      return { ok: false, error: `Bentrok dengan jadwal kuliah ${kuliahClash.nama_mata_kuliah} (${kuliahClash.hari} ${kuliahClash.jam_mulai}–${kuliahClash.jam_selesai}).` };
    }

    // Check overlap with other registered praktikum shifts
    const myOtherKrsMpIds = db.krs_praktikum
      .filter((kp) => kp.id_krs === krs.id_krs && kp.id_krs_praktikum !== id_krs_praktikum)
      .map((kp) => kp.id_krs_praktikum);
    const otherShiftClash = db.pendaftaran_shift
      .filter((p) => myOtherKrsMpIds.includes(p.id_krs_praktikum))
      .map((p) => shiftsWithQuota.find((s) => s.id_shift === p.id_shift))
      .find((s) => s && s.hari === shift.hari && isTimeOverlap(shift.jam_mulai, shift.jam_selesai, s.jam_mulai, s.jam_selesai));
    if (otherShiftClash) {
      return { ok: false, error: `Bentrok dengan shift ${otherShiftClash.nama_mp} (${otherShiftClash.hari} ${otherShiftClash.jam_mulai}–${otherShiftClash.jam_selesai}).` };
    }

    setDb((prev) => {
      const nextId = Math.max(0, ...prev.pendaftaran_shift.map((p) => p.id_pendaftaran)) + 1;
      const nextNotifId = Math.max(0, ...prev.notifikasi.map((n) => n.id_notifikasi)) + 1;
      const nextLogId = Math.max(0, ...prev.audit_logs.map((l) => l.id_log)) + 1;
      const userObj = prev.users.find((u) => u.id_user === currentUserId);

      return {
        ...prev,
        pendaftaran_shift: [
          ...prev.pendaftaran_shift,
          { id_pendaftaran: nextId, id_krs_praktikum, id_shift, created_at: nowStamp() }
        ],
        notifikasi: [
          {
            id_notifikasi: nextNotifId,
            id_user: currentUserId,
            pesan: `Pendaftaran ${shift.nama_mp} pada Shift ${shift.hari} ${shift.jam_mulai}–${shift.jam_selesai} berhasil tercatat.`,
            status_baca: 'belum_dibaca',
            created_at: nowStamp()
          },
          ...prev.notifikasi
        ],
        audit_logs: [
          {
            id_log: nextLogId,
            id_user: currentUserId,
            aksi: 'DAFTAR_SHIFT',
            entitas: 'pendaftaran_shift',
            keterangan: `Mahasiswa ${userObj?.nama || ''} mendaftar ${shift.kode_mp} pada Shift ${shift.id_shift}`,
            created_at: nowStamp()
          },
          ...prev.audit_logs
        ]
      };
    });
    return { ok: true };
  };

  // Mahasiswa: Request Tukar Shift (UC-06)
  const requestSwapShift = (id_pendaftaran, id_shift_asal, id_shift_tujuan, alasan) => {
    if (!isPeriodOpen) {
      return { ok: false, error: 'Pengajuan tukar shift hanya tersedia selama masa pendaftaran aktif.' };
    }
    if (!alasan.trim()) {
      return { ok: false, error: 'Alasan akademik pertukaran shift wajib diisi.' };
    }
    if (id_shift_asal === id_shift_tujuan) {
      return { ok: false, error: 'Shift tujuan tidak boleh sama dengan shift asal.' };
    }
    const targetShift = shiftsWithQuota.find((s) => s.id_shift === id_shift_tujuan);
    if (!targetShift || targetShift.sisa_kuota <= 0) {
      return { ok: false, error: 'Kuota shift tujuan sudah penuh.' };
    }
    const pendingSame = db.pengajuan_tukar_shift.find(
      (x) => x.id_pendaftaran === id_pendaftaran && x.status === 'menunggu'
    );
    if (pendingSame) {
      return { ok: false, error: 'Masih ada pengajuan tukar shift yang menunggu keputusan untuk praktikum ini.' };
    }

    setDb((prev) => {
      const nextId = Math.max(0, ...prev.pengajuan_tukar_shift.map((x) => x.id_pengajuan)) + 1;
      return {
        ...prev,
        pengajuan_tukar_shift: [
          {
            id_pengajuan: nextId,
            id_pendaftaran,
            id_shift_asal,
            id_shift_tujuan,
            alasan: alasan.trim(),
            status: 'menunggu',
            catatan_keputusan: null,
            created_at: nowStamp()
          },
          ...prev.pengajuan_tukar_shift
        ]
      };
    });
    return { ok: true };
  };

  const markAllNotifRead = (userId) => {
    setDb((prev) => ({
      ...prev,
      notifikasi: prev.notifikasi.map((n) =>
        n.id_user === userId ? { ...n, status_baca: 'sudah_dibaca' } : n
      )
    }));
  };

  // Koordinator: Verify or Reject KRS (UC-05)
  const processKrsVerification = (id_krs, approve, catatan) => {
    if (!approve && !catatan?.trim()) {
      return { ok: false, error: 'Catatan verifikasi wajib diisi saat menolak KRS.' };
    }
    const krs = db.krs_semester.find((k) => k.id_krs === id_krs);
    const mhs = db.users.find((u) => u.id_user === krs?.id_user);
    setDb((prev) => {
      const nextNotifId = Math.max(0, ...prev.notifikasi.map((n) => n.id_notifikasi)) + 1;
      const nextLogId = Math.max(0, ...prev.audit_logs.map((l) => l.id_log)) + 1;
      return {
        ...prev,
        krs_semester: prev.krs_semester.map((k) =>
          k.id_krs === id_krs
            ? {
              ...k,
              status: approve ? 'terverifikasi' : 'ditolak',
              catatan_verifikasi: approve ? (catatan?.trim() || null) : catatan.trim()
            }
            : k
        ),
        notifikasi: [
          {
            id_notifikasi: nextNotifId,
            id_user: krs.id_user,
            pesan: approve
              ? 'KRS semester Ganjil 2026/2027 Anda telah Terverifikasi. Silakan pilih rekomendasi shift.'
              : `KRS Anda Ditolak: ${catatan.trim()}`,
            status_baca: 'belum_dibaca',
            created_at: nowStamp()
          },
          ...prev.notifikasi
        ],
        audit_logs: [
          {
            id_log: nextLogId,
            id_user: currentUserId,
            aksi: approve ? 'VERIFIKASI_KRS' : 'TOLAK_KRS',
            entitas: 'krs_semester',
            keterangan: `${approve ? 'Memverifikasi' : 'Menolak'} KRS ${mhs?.nama || ''}`,
            created_at: nowStamp()
          },
          ...prev.audit_logs
        ]
      };
    });
    return { ok: true };
  };

  // Koordinator: Approve or Reject Swap Shift (UC-07)
  const processSwapDecision = (id_pengajuan, approve, catatan) => {
    if (!approve && !catatan?.trim()) {
      return { ok: false, error: 'Catatan keputusan wajib diisi saat menolak pengajuan tukar shift.' };
    }
    const req = db.pengajuan_tukar_shift.find((p) => p.id_pengajuan === id_pengajuan);
    if (!req) return { ok: false, error: 'Pengajuan tidak ditemukan.' };
    if (req.status !== 'menunggu') {
      return { ok: false, error: 'Pengajuan tukar shift ini sudah diproses sebelumnya.' };
    }
    const targetShift = shiftsWithQuota.find((s) => s.id_shift === req.id_shift_tujuan);
    if (approve && (!targetShift || targetShift.sisa_kuota <= 0)) {
      return { ok: false, error: 'Kuota shift tujuan sudah penuh.' };
    }
    const reg = db.pendaftaran_shift.find((p) => p.id_pendaftaran === req.id_pendaftaran);
    const krsMp = db.krs_praktikum.find((km) => km.id_krs_praktikum === reg?.id_krs_praktikum);
    const krs = db.krs_semester.find((k) => k.id_krs === krsMp?.id_krs);
    const mhs = db.users.find((u) => u.id_user === krs?.id_user);

    setDb((prev) => {
      const nextNotifId = Math.max(0, ...prev.notifikasi.map((n) => n.id_notifikasi)) + 1;
      const nextLogId = Math.max(0, ...prev.audit_logs.map((l) => l.id_log)) + 1;
      return {
        ...prev,
        pengajuan_tukar_shift: prev.pengajuan_tukar_shift.map((p) =>
          p.id_pengajuan === id_pengajuan
            ? {
              ...p,
              status: approve ? 'disetujui' : 'ditolak',
              catatan_keputusan: catatan?.trim() || (approve ? 'Disetujui Koordinator Asisten.' : '')
            }
            : p
        ),
        pendaftaran_shift: approve
          ? prev.pendaftaran_shift.map((p) =>
            p.id_pendaftaran === req.id_pendaftaran ? { ...p, id_shift: req.id_shift_tujuan } : p
          )
          : prev.pendaftaran_shift,
        notifikasi: [
          {
            id_notifikasi: nextNotifId,
            id_user: krs?.id_user || 3,
            pesan: approve
              ? `Pengajuan tukar shift ke ${targetShift.hari} ${targetShift.jam_mulai}–${targetShift.jam_selesai} telah Disetujui.`
              : `Pengajuan tukar shift Ditolak: ${catatan.trim()}`,
            status_baca: 'belum_dibaca',
            created_at: nowStamp()
          },
          ...prev.notifikasi
        ],
        audit_logs: [
          {
            id_log: nextLogId,
            id_user: currentUserId,
            aksi: approve ? 'SETUJUI_TUKAR_SHIFT' : 'TOLAK_TUKAR_SHIFT',
            entitas: 'pengajuan_tukar_shift',
            keterangan: `${approve ? 'Menyetujui' : 'Menolak'} tukar shift ${mhs?.nama || ''} (Shift ${req.id_shift_asal} → Shift ${req.id_shift_tujuan})`,
            created_at: nowStamp()
          },
          ...prev.audit_logs
        ]
      };
    });
    return { ok: true };
  };

  // Koordinator: Update Periode Pendaftaran (UC-13)
  const updatePeriode = (patch) => {
    setDb((prev) => {
      const nextLogId = Math.max(0, ...prev.audit_logs.map((l) => l.id_log)) + 1;
      return {
        ...prev,
        periode_pendaftaran: prev.periode_pendaftaran.map((p) =>
          p.is_aktif === 1 ? { ...p, ...patch } : p
        ),
        audit_logs: [
          {
            id_log: nextLogId,
            id_user: currentUserId,
            aksi: 'ATUR_PERIODE',
            entitas: 'periode_pendaftaran',
            keterangan: `Memperbarui periode pendaftaran (mode: ${patch.mode_override || activePeriod.mode_override})`,
            created_at: nowStamp()
          },
          ...prev.audit_logs
        ]
      };
    });
    return { ok: true };
  };

  // Koordinator: Master Shift CRUD (UC-02)
  const validateShiftPayload = (payload, currentShiftId = null) => {
    if (!payload.jam_mulai || !payload.jam_selesai || payload.jam_mulai >= payload.jam_selesai) {
      return 'Jam selesai harus lebih besar dari jam mulai.';
    }
    const kuota = Number(payload.kuota);
    if (!kuota || kuota < 1) {
      return 'Kuota shift minimal 1 peserta.';
    }
    const ruang = db.ruang_lab.find((r) => r.id_ruang === Number(payload.id_ruang));
    if (ruang && kuota > ruang.kapasitas_kursi) {
      return `Kuota (${kuota}) melebihi kapasitas kursi ${ruang.nama_ruang} (${ruang.kapasitas_kursi} kursi).`;
    }
    if (currentShiftId) {
      const terisi = db.pendaftaran_shift.filter((p) => p.id_shift === currentShiftId).length;
      if (kuota < terisi) {
        return `Kuota baru (${kuota}) tidak boleh lebih kecil dari peserta yang sudah terdaftar (${terisi}).`;
      }
    }
    return null;
  };

  const addShift = (payload) => {
    const err = validateShiftPayload(payload);
    if (err) return { ok: false, error: err };
    setDb((prev) => {
      const nextId = Math.max(0, ...prev.shift_praktikum.map((s) => s.id_shift)) + 1;
      return {
        ...prev,
        shift_praktikum: [
          ...prev.shift_praktikum,
          { id_shift: nextId, id_periode: activePeriod.id_periode, ...payload, id_mp: Number(payload.id_mp), id_ruang: Number(payload.id_ruang), kuota: Number(payload.kuota) }
        ]
      };
    });
    return { ok: true };
  };

  const updateShift = (id_shift, payload) => {
    const err = validateShiftPayload(payload, id_shift);
    if (err) return { ok: false, error: err };
    setDb((prev) => ({
      ...prev,
      shift_praktikum: prev.shift_praktikum.map((s) =>
        s.id_shift === id_shift
          ? { ...s, ...payload, id_mp: Number(payload.id_mp), id_ruang: Number(payload.id_ruang), kuota: Number(payload.kuota) }
          : s
      )
    }));
    return { ok: true };
  };

  const deleteShift = (id_shift) => {
    const used = db.pendaftaran_shift.some((p) => p.id_shift === id_shift);
    if (used) {
      return { ok: false, error: 'Shift tidak dapat dihapus karena sudah memiliki peserta terdaftar (RESTRICT).' };
    }
    setDb((prev) => ({
      ...prev,
      shift_praktikum: prev.shift_praktikum.filter((s) => s.id_shift !== id_shift)
    }));
    return { ok: true };
  };

  // Koordinator: Mata Praktikum CRUD (UC-02)
  const addMataPraktikum = ({ kode_mp, nama_mp }) => {
    const kode = kode_mp.trim().toUpperCase();
    const nama = nama_mp.trim();
    if (!kode || !nama) return { ok: false, error: 'Kode dan nama mata praktikum wajib diisi.' };
    if (db.mata_praktikum.some((m) => m.kode_mp.toUpperCase() === kode)) {
      return { ok: false, error: `Kode praktikum "${kode}" sudah terdaftar.` };
    }
    setDb((prev) => ({
      ...prev,
      mata_praktikum: [
        ...prev.mata_praktikum,
        { id_mp: Math.max(0, ...prev.mata_praktikum.map((m) => m.id_mp)) + 1, kode_mp: kode, nama_mp: nama }
      ]
    }));
    return { ok: true };
  };

  const updateMataPraktikum = (id_mp, { kode_mp, nama_mp }) => {
    const kode = kode_mp.trim().toUpperCase();
    const nama = nama_mp.trim();
    if (!kode || !nama) return { ok: false, error: 'Kode dan nama mata praktikum wajib diisi.' };
    if (db.mata_praktikum.some((m) => m.id_mp !== id_mp && m.kode_mp.toUpperCase() === kode)) {
      return { ok: false, error: `Kode praktikum "${kode}" sudah dipakai.` };
    }
    setDb((prev) => ({
      ...prev,
      mata_praktikum: prev.mata_praktikum.map((m) =>
        m.id_mp === id_mp ? { ...m, kode_mp: kode, nama_mp: nama } : m
      )
    }));
    return { ok: true };
  };

  const deleteMataPraktikum = (id_mp) => {
    const usedInShift = db.shift_praktikum.some((s) => s.id_mp === id_mp);
    const usedInKrs = db.krs_praktikum.some((k) => k.id_mp === id_mp);
    if (usedInShift || usedInKrs) {
      return { ok: false, error: 'Mata praktikum tidak dapat dihapus karena masih digunakan pada Shift atau KRS (RESTRICT).' };
    }
    setDb((prev) => ({
      ...prev,
      mata_praktikum: prev.mata_praktikum.filter((m) => m.id_mp !== id_mp)
    }));
    return { ok: true };
  };

  // Koordinator: Ruang Lab CRUD (UC-02)
  const addRuangLab = ({ nama_ruang, kapasitas_kursi }) => {
    const nama = nama_ruang.trim();
    const kap = Number(kapasitas_kursi);
    if (!nama || !kap || kap < 1) return { ok: false, error: 'Nama ruang dan kapasitas kursi (>0) wajib diisi.' };
    setDb((prev) => ({
      ...prev,
      ruang_lab: [
        ...prev.ruang_lab,
        { id_ruang: Math.max(0, ...prev.ruang_lab.map((r) => r.id_ruang)) + 1, nama_ruang: nama, kapasitas_kursi: kap }
      ]
    }));
    return { ok: true };
  };

  const updateRuangLab = (id_ruang, { nama_ruang, kapasitas_kursi }) => {
    const nama = nama_ruang.trim();
    const kap = Number(kapasitas_kursi);
    if (!nama || !kap || kap < 1) return { ok: false, error: 'Nama ruang dan kapasitas kursi (>0) wajib diisi.' };
    setDb((prev) => ({
      ...prev,
      ruang_lab: prev.ruang_lab.map((r) =>
        r.id_ruang === id_ruang ? { ...r, nama_ruang: nama, kapasitas_kursi: kap } : r
      )
    }));
    return { ok: true };
  };

  const deleteRuangLab = (id_ruang) => {
    if (db.shift_praktikum.some((s) => s.id_ruang === id_ruang)) {
      return { ok: false, error: 'Ruang lab tidak dapat dihapus karena masih dipakai oleh jadwal shift (RESTRICT).' };
    }
    setDb((prev) => ({
      ...prev,
      ruang_lab: prev.ruang_lab.filter((r) => r.id_ruang !== id_ruang)
    }));
    return { ok: true };
  };

  const toggleUserStatus = (id_user) => {
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id_user === id_user ? { ...u, status_aktif: u.status_aktif === 1 ? 0 : 1 } : u
      )
    }));
  };

  const addUser = (payload) => {
    const nomor_induk = payload.nomor_induk.trim();
    const nama = payload.nama.trim();
    const email = payload.email.trim().toLowerCase();
    const password = (payload.password || 'password123').trim();
    if (!nomor_induk || !nama || !email) {
      return { ok: false, error: 'NIM/NIP, nama lengkap, dan email wajib diisi.' };
    }
    if (db.users.some((u) => u.email.toLowerCase() === email || u.nomor_induk.toLowerCase() === nomor_induk.toLowerCase())) {
      return { ok: false, error: 'Email atau NIM/NIP sudah terdaftar pada sistem.' };
    }
    setDb((prev) => {
      const nextId = Math.max(0, ...prev.users.map((u) => u.id_user)) + 1;
      return {
        ...prev,
        users: [...prev.users, { id_user: nextId, status_aktif: 1, nomor_induk, nama, email, password, role: payload.role }]
      };
    });
    return { ok: true };
  };

  const updateUser = (id_user, payload) => {
    const nomor_induk = payload.nomor_induk.trim();
    const nama = payload.nama.trim();
    const email = payload.email.trim().toLowerCase();
    if (!nomor_induk || !nama || !email) {
      return { ok: false, error: 'NIM/NIP, nama lengkap, dan email wajib diisi.' };
    }
    if (db.users.some((u) => u.id_user !== id_user && (u.email.toLowerCase() === email || u.nomor_induk.toLowerCase() === nomor_induk.toLowerCase()))) {
      return { ok: false, error: 'Email atau NIM/NIP sudah digunakan akun lain.' };
    }
    setDb((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id_user === id_user
          ? {
            ...u,
            nomor_induk,
            nama,
            email,
            role: payload.role,
            ...(payload.password?.trim() ? { password: payload.password.trim() } : {})
          }
          : u
      )
    }));
    return { ok: true };
  };

  const value = {
    db,
    currentUser,
    activePeriod,
    isPeriodOpen,
    shiftsWithQuota,
    login,
    logout,
    resetDemo,
    submitKrs,
    registerShift,
    requestSwapShift,
    markAllNotifRead,
    processKrsVerification,
    processSwapDecision,
    updatePeriode,
    addShift,
    updateShift,
    deleteShift,
    addMataPraktikum,
    updateMataPraktikum,
    deleteMataPraktikum,
    addRuangLab,
    updateRuangLab,
    deleteRuangLab,
    toggleUserStatus,
    addUser,
    updateUser
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
