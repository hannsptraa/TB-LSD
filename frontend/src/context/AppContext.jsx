
import React, {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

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

  // Simpan state db sementara
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore storage errors
    }
  }, [db]);

  // Simpan ID pengguna yang sedang login
  useEffect(() => {
    try {
      if (currentUserId) {
        localStorage.setItem('jadwalprak_uid', String(currentUserId));
      } else {
        localStorage.removeItem('jadwalprak_uid');
      }
    } catch {
      // ignore storage errors
    }
  }, [currentUserId]);

  const currentUser = authUser;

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
        `${API_BASE_URL}/auth/login`,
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

      const { token, user } = result.data;

      setCurrentUserId(user.id_user);
      setAuthUser(user);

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

  const value = {
    db,
    currentUser,
    login,
    logout
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);

  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }

  return ctx;
}
