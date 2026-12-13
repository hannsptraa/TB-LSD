import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import KrsPage from './pages/mahasiswa/KrsPage';
import BerandaPage from './pages/mahasiswa/BerandaPage';
import PilihShiftPage from './pages/mahasiswa/PilihShiftPage';
import JadwalPdfPage from './pages/mahasiswa/JadwalPdfPage';
import TukarShiftPage from './pages/mahasiswa/TukarShiftPage';
import RiwayatNotifikasiPage from './pages/mahasiswa/RiwayatNotifikasiPage';
import DasborKoordinatorPage from './pages/koordinator/DasborKoordinatorPage';
import VerifikasiKrsPage from './pages/koordinator/VerifikasiKrsPage';
import PersetujuanTukarPage from './pages/koordinator/PersetujuanTukarPage';
import MasaPendaftaranPage from './pages/koordinator/MasaPendaftaranPage';
import MasterShiftLabPage from './pages/koordinator/MasterShiftLabPage';
import KelolaAkunPage from './pages/koordinator/KelolaAkunPage';
import RekapPemerataanPage from './pages/kalab/RekapPemerataanPage';
import DaftarPesertaPage from './pages/kalab/DaftarPesertaPage';

function RequireRole({ role, children }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  if (currentUser.role !== role) return <Navigate to="/login" replace />;
  return children;
}

function AppRoutes() {
  const { authLoading } = useApp();

  if (authLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center text-sm text-slate-600">
        Memeriksa sesi...
      </main>
    );
  }

  return (
    <Routes>
          <Route path="/login" element={<LoginPage />} />

          {/* Portal Mahasiswa */}
          <Route path="/mahasiswa/beranda" element={<RequireRole role="mahasiswa"><BerandaPage /></RequireRole>} />
          <Route path="/mahasiswa/krs" element={<RequireRole role="mahasiswa"><KrsPage /></RequireRole>} />
          <Route path="/mahasiswa/shift" element={<RequireRole role="mahasiswa"><PilihShiftPage /></RequireRole>} />
          <Route path="/mahasiswa/jadwal" element={<RequireRole role="mahasiswa"><JadwalPdfPage /></RequireRole>} />
          <Route path="/mahasiswa/tukar" element={<RequireRole role="mahasiswa"><TukarShiftPage /></RequireRole>} />
          <Route path="/mahasiswa/riwayat" element={<RequireRole role="mahasiswa"><RiwayatNotifikasiPage /></RequireRole>} />

          {/* Portal Koordinator Asisten */}
          <Route path="/koordinator/dasbor" element={<RequireRole role="koordinator"><DasborKoordinatorPage /></RequireRole>} />
          <Route path="/koordinator/verifikasi-krs" element={<RequireRole role="koordinator"><VerifikasiKrsPage /></RequireRole>} />
          <Route path="/koordinator/tukar-shift" element={<RequireRole role="koordinator"><PersetujuanTukarPage /></RequireRole>} />
          <Route path="/koordinator/periode" element={<RequireRole role="koordinator"><MasaPendaftaranPage /></RequireRole>} />
          <Route path="/koordinator/master" element={<RequireRole role="koordinator"><MasterShiftLabPage /></RequireRole>} />
          <Route path="/koordinator/akun" element={<RequireRole role="koordinator"><KelolaAkunPage /></RequireRole>} />

          {/* Portal Kepala Laboratorium (Hanya-Baca) */}
          <Route path="/kalab/pemerataan" element={<RequireRole role="kepala_lab"><RekapPemerataanPage /></RequireRole>} />
          <Route path="/kalab/peserta" element={<RequireRole role="kepala_lab"><DaftarPesertaPage /></RequireRole>} />

          <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  );
}
