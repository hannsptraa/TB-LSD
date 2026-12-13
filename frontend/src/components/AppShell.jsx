
import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  FileText,
  Calendar,
  ShieldCheck,
  RefreshCw,
  Bell,
  Users,
  Settings,
  BarChart3,
  Download,
  LogOut
} from 'lucide-react';
import { BrandLockup } from './Logo';
import StatusBadge from './StatusBadge';
import { useApp } from '../context/AppContext';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const NOTIFICATION_UPDATE_EVENT = 'jadwalprak-notifikasi-updated';

const ROLE_MENUS = {
  mahasiswa: [
    { to: '/mahasiswa/beranda', label: 'Beranda', icon: Home },
    { to: '/mahasiswa/krs', label: 'Data KRS Saya', icon: FileText },
    { to: '/mahasiswa/shift', label: 'Pemilihan Shift', icon: Calendar },
    { to: '/mahasiswa/jadwal', label: 'Jadwal & Bukti PDF', icon: ShieldCheck },
    { to: '/mahasiswa/tukar', label: 'Tukar Shift', icon: RefreshCw },
    { to: '/mahasiswa/riwayat', label: 'Riwayat & Notifikasi', icon: Bell, showNotif: true }
  ],
  koordinator: [
    { to: '/koordinator/dasbor', label: 'Dasbor Operasional', icon: Home },
    { to: '/koordinator/verifikasi-krs', label: 'Verifikasi KRS', icon: FileText },
    { to: '/koordinator/tukar-shift', label: 'Persetujuan Tukar Shift', icon: RefreshCw },
    { to: '/koordinator/periode', label: 'Masa Pendaftaran', icon: Calendar },
    { to: '/koordinator/master', label: 'Master Shift & Lab', icon: Settings },
    { to: '/koordinator/akun', label: 'Kelola Akun', icon: Users }
  ],
  kepala_lab: [
    { to: '/kalab/pemerataan', label: 'Rekap Pemerataan', icon: BarChart3 },
    { to: '/kalab/peserta', label: 'Daftar Peserta Final', icon: Download }
  ]
};

export default function AppShell({
  eyebrow,
  title,
  subtitle,
  headerRight,
  children
}) {
  const { currentUser, logout } = useApp();

  const navigate = useNavigate();

  const [unreadNotif, setUnreadNotif] = useState(0);
  const [activePeriod, setActivePeriod] = useState(null);
  const [isPeriodOpen, setIsPeriodOpen] = useState(false);

  // ==================================================
  // AMBIL PERIODE AKTIF DARI API
  // ==================================================

  useEffect(() => {
    let mounted = true;

    const loadActivePeriod = async () => {
      try {
        const response = await fetch(
          `${API_BASE_URL}/periode-pendaftaran/publik/aktif`
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || 'Gagal mengambil periode aktif.'
          );
        }

        if (!mounted) return;

        const periode = result.data || null;

        setActivePeriod(periode);

        if (!periode || Number(periode.is_aktif) !== 1) {
          setIsPeriodOpen(false);
          return;
        }

        let statusOpen = false;

        if (periode.mode_override === 'buka_manual') {
          statusOpen = true;
        } else if (periode.mode_override === 'tutup_manual') {
          statusOpen = false;
        } else if (periode.mode_override === 'otomatis') {
          const now = new Date();
          const buka = new Date(periode.tanggal_buka);
          const tutup = new Date(periode.tanggal_tutup);

          statusOpen = now >= buka && now < tutup;
        }

        setIsPeriodOpen(statusOpen);

      } catch (error) {
        console.error('Load Active Period Error:', error);

        if (mounted) {
          setActivePeriod(null);
          setIsPeriodOpen(false);
        }
      }
    };

    loadActivePeriod();

    return () => {
      mounted = false;
    };
  }, []);

  // ==================================================
  // AMBIL JUMLAH NOTIFIKASI BELUM DIBACA DARI API
  // ==================================================

  useEffect(() => {
    let mounted = true;

    const loadUnreadNotifications = async () => {
      const token = localStorage.getItem('jadwalprak_token');

      if (!token || !currentUser?.id_user) {
        if (mounted) {
          setUnreadNotif(0);
        }
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/notifikasi/me`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(
            result.message || 'Gagal mengambil notifikasi.'
          );
        }

        if (mounted) {
          setUnreadNotif(
            Number(result.data?.unreadCount) || 0
          );
        }

      } catch (error) {
        console.error('Load Notification Count Error:', error);
      }
    };

    const handleNotificationUpdate = () => {
      loadUnreadNotifications();
    };

    loadUnreadNotifications();

    window.addEventListener(
      NOTIFICATION_UPDATE_EVENT,
      handleNotificationUpdate
    );

    return () => {
      mounted = false;

      window.removeEventListener(
        NOTIFICATION_UPDATE_EVENT,
        handleNotificationUpdate
      );
    };
  }, [currentUser?.id_user]);

  // ==================================================
  // VALIDASI USER
  // ==================================================

  if (!currentUser) return null;

  const menus = ROLE_MENUS[currentUser.role] || [];

  // ==================================================
  // DATA PROFIL USER
  // ==================================================

  const initials = currentUser.nama
    .replace(/^Dr\.\s+/i, '')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  // ==================================================
  // LOGOUT
  // ==================================================

  const handleLogout = async () => {
    const result = await logout();
    navigate('/login', {
      state: {
        logoutWarning: result.warning
      }
    });
  };

  // ==================================================
  // RENDER UI
  // ==================================================

  return (
    <div className="min-h-screen flex bg-[#F8FAFB] text-[#0F172A]">

      {/* ==================================================
          SIDEBAR
      ================================================== */}

      <aside className="no-print w-[252px] shrink-0 bg-[#0E4D53] text-white flex flex-col justify-between px-4 py-5 sticky top-0 h-screen">

        <div className="space-y-6">

          {/* LOGO */}
          <div className="px-1.5">
            <BrandLockup theme="dark" size="sm" />
          </div>

          {/* MENU NAVIGASI */}
          <nav className="space-y-1">

            {menus.map((item) => {
              const Icon = item.icon;

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-2.5 px-3 py-2 rounded-[10px] text-[13px] transition-all ${isActive
                      ? 'bg-white text-[#0E4D53] font-semibold shadow-sm'
                      : 'text-white/80 hover:text-white hover:bg-white/10 font-medium'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-2.5 min-w-0">

                        <Icon
                          className={`w-[17px] h-[17px] shrink-0 ${isActive
                            ? 'text-[#0E4D53]'
                            : 'text-white/75'
                            }`}
                        />

                        <span className="truncate">
                          {item.label}
                        </span>

                      </span>

                      {/* BADGE NOTIFIKASI */}
                      {item.showNotif && unreadNotif > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${isActive
                            ? 'bg-[#0E4D53] text-white'
                            : 'bg-white/20 text-white'
                            }`}
                        >
                          {unreadNotif}
                        </span>
                      )}

                    </>
                  )}
                </NavLink>
              );
            })}

          </nav>
        </div>

        {/* ==================================================
            INFORMASI PERIODE DAN PROFIL USER
        ================================================== */}

        <div className="space-y-3">

          {/* INFORMASI PERIODE AKTIF */}
          <div className="px-3 py-2.5 rounded-[10px] bg-white/[0.08] text-[11px]">

            {activePeriod ? (
              <>
                <p className="font-semibold uppercase tracking-[0.08em] text-white/70">
                  {activePeriod.semester} {activePeriod.tahun_ajaran}
                </p>

                <p className="text-white/95 font-medium mt-0.5">
                  {isPeriodOpen
                    ? 'Pendaftaran dibuka'
                    : 'Pendaftaran ditutup'}
                </p>
              </>
            ) : (
              <p className="font-medium text-white/70">
                Periode aktif belum tersedia.
              </p>
            )}

          </div>

          {/* PROFIL USER */}
          <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 px-1">

            <div className="flex items-center gap-2.5 min-w-0">

              <div className="w-8 h-8 rounded-full bg-white text-[#0E4D53] text-[11px] font-bold flex items-center justify-center shrink-0">
                {initials}
              </div>

              <div className="min-w-0">

                <p className="text-[12px] font-semibold text-white truncate">
                  {currentUser.nama}
                </p>

                <p className="text-[11px] text-white/65 truncate">
                  {currentUser.nomor_induk}
                </p>

              </div>

            </div>

            {/* TOMBOL LOGOUT */}
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar Akun"
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>

          </div>

        </div>
      </aside>

      {/* ==================================================
          MAIN CONTENT AREA
      ================================================== */}

      <div className="flex-1 min-w-0 flex flex-col">

        {/* ==================================================
            TOP UTILITY BAR
        ================================================== */}

        <header className="no-print h-14 bg-white border-b border-[#EAECF0] px-8 flex items-center justify-between gap-4 sticky top-0 z-10">

          <div className="flex items-center gap-2.5 min-w-0">

            {eyebrow && (
              <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#64748B] truncate">
                {eyebrow}
              </span>
            )}

          </div>

          <div className="flex items-center gap-2.5 shrink-0">

            {/* STATUS PERIODE */}
            <StatusBadge
              status={isPeriodOpen ? 'aktif' : 'tutup'}
            />

            {/* JUMLAH NOTIFIKASI MAHASISWA */}
            {currentUser.role === 'mahasiswa' && (
              <NavLink
                to="/mahasiswa/riwayat"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#EAECF0] bg-white hover:border-[#CBD5E1] text-[12px] font-medium text-[#334155] transition-colors"
              >
                <Bell className="w-3.5 h-3.5 text-[#0E4D53]" />

                <span>{unreadNotif}</span>
              </NavLink>
            )}

            {/* AVATAR */}
            <div className="w-7 h-7 rounded-full bg-[#0E4D53] text-white text-[11px] font-semibold flex items-center justify-center">
              {initials}
            </div>

          </div>

        </header>

        {/* ==================================================
            MAIN WORKSPACE CANVAS
        ================================================== */}

        <main className="flex-1 px-8 py-7 max-w-[1280px] w-full mx-auto space-y-6">

          {/* PAGE HEADING */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">

            <div>

              <h1 className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-tight">
                {title}
              </h1>

              {subtitle && (
                <p className="text-[13px] text-[#64748B] mt-1">
                  {subtitle}
                </p>
              )}

            </div>

            {headerRight && (
              <div className="flex items-center gap-2 shrink-0">
                {headerRight}
              </div>
            )}

          </div>

          {/* PAGE CONTENT */}
          {children}

        </main>
      </div>
    </div>
  );
}
