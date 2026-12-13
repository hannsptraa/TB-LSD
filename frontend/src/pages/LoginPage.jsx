import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { BrandLockup } from '../components/Logo';
import { useApp } from '../context/AppContext';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export default function LoginPage() {
  const { login, authError } = useApp();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [activePeriod, setActivePeriod] = useState(null);
  const logoutWarning = location.state?.logoutWarning;

  useEffect(() => {
    let cancelled = false;

    const loadActivePeriod = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/periode-pendaftaran/publik/aktif`
        );

        const result = await response.json().catch(() => ({}));

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Gagal mengambil periode akademik.'
          );
        }

        if (!cancelled) {
          setActivePeriod(result.data || null);
        }
      } catch (err) {
        console.error('Load Active Period Error:', err);
      }
    };

    loadActivePeriod();

    return () => {
      cancelled = true;
    };
  }, []);

  const routeAfterLogin = async (user) => {
    if (user.role === 'koordinator') {
      navigate('/koordinator/dasbor');
      return;
    }

    if (user.role === 'kepala_lab') {
      navigate('/kalab/pemerataan');
      return;
    }

    // Mahasiswa: cek status KRS dari database
    try {
      const token = localStorage.getItem('jadwalprak_token');

      if (!token) {
        throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
      }

      const response = await fetch(`${API_BASE_URL}/krs/me`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok || !result.success) {
        throw new Error(
          result.message || 'Gagal memeriksa status KRS.'
        );
      }

      const krs = result.data?.krs;

      if (krs?.status === 'terverifikasi') {
        navigate('/mahasiswa/beranda');
      } else {
        navigate('/mahasiswa/krs');
      }

    } catch (err) {
      setError(err.message);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');

    const res = await login(identifier, password);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    await routeAfterLogin(res.user);
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-white">
      {/* Left Brand Aside (5/12) — HD UNAND campus photo with subtle dark-green scrim */}
      <aside className="lg:col-span-5 relative overflow-hidden bg-[#0E4D53] text-white px-8 py-10 lg:px-14 lg:py-14 flex flex-col justify-between">
        <img
          src="/unand-bg.jpg"
          alt="Gedung Universitas Andalas"
          className="pointer-events-none select-none absolute inset-0 w-full h-full object-cover object-center"
        />
        <div className="pointer-events-none absolute inset-0 bg-[#09383C]/45" />

        <div className="relative z-10">
          <BrandLockup theme="dark" size="lg" />
        </div>

        <div className="relative z-10 my-10 lg:my-0 space-y-3 max-w-md">
          <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-white/80">
            LABORATORIUM SYSTEMS DEVELOPMENT
          </p>
          <h1 className="text-[28px] lg:text-[34px] font-bold tracking-tight leading-tight text-white">
            Sistem Pendaftaran Jadwal Praktikum
          </h1>
          <p className="text-[14px] leading-relaxed text-white/85">
            Pemilihan shift praktikum berbasis KRS semester berjalan dengan rekomendasi jadwal bebas bentrok.
          </p>
        </div>

        <div className="relative z-10">
          <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-white/90">
            SEMESTER {activePeriod?.semester ? String(activePeriod.semester).toUpperCase() : '-'} {activePeriod?.tahun_ajaran || ''}
          </p>
        </div>
      </aside>

      {/* Right Airy Flat Login Panel (7/12) */}
      <section className="lg:col-span-7 flex items-center justify-center px-6 py-12 bg-white -mt-4 lg:mt-0 rounded-t-3xl lg:rounded-none relative z-20">
        <div className="w-full max-w-[396px] space-y-7">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold tracking-[0.14em] uppercase text-[#64748B]">
              AKSES AKUN
            </p>
            <h2 className="text-[26px] lg:text-[28px] font-bold tracking-tight text-[#0F172A]">
              Masuk ke akun Anda
            </h2>
          </div>

          {(error || authError) && (
            <div className="px-4 py-3 rounded-lg bg-white border border-[#E2E8F0] border-[#FCA5A5] text-[12px] text-[#B91C1C]">
              {error || authError}
            </div>
          )}

          {logoutWarning && (
            <div className="px-4 py-3 rounded-lg bg-amber-50 border border-amber-200 text-[12px] text-amber-800">
              {logoutWarning}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="identifier" className="block text-[13px] font-medium text-[#334155]">
                Email atau NIM / NIP
              </label>
              <input
                id="identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="contoh: aulia.rahma@example.com"
                className="w-full px-4 py-3 rounded-[10px] border border-[#CBD5E1] bg-white text-[14px] font-mono text-[#0F172A] placeholder:font-sans placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E4D53] focus:ring-2 focus:ring-[#14B8A6]/25 transition"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-[13px] font-medium text-[#334155]">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPw ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full px-4 py-3 pr-11 rounded-[10px] border border-[#CBD5E1] bg-white text-[14px] font-mono text-[#0F172A] placeholder:font-sans placeholder:text-[#94A3B8] focus:outline-none focus:border-[#0E4D53] focus:ring-2 focus:ring-[#0E4D53]/15 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[#64748B] hover:text-[#0F172A]"
                  aria-label="Tampilkan atau sembunyikan password"
                >
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3.5 rounded-[10px] bg-[#0E4D53] hover:bg-[#09383C] text-white text-[14px] font-semibold transition-colors"
            >
              Masuk
            </button>
          </form>

          <div className="pt-2 text-center">
            <p className="text-[12px] text-[#94A3B8]">
              © 2026 Laboratorium Systems Development · JadwalPrak
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}