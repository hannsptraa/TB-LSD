import React from 'react';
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

export default function AppShell({ eyebrow, title, subtitle, headerRight, children }) {
  const { currentUser, db, activePeriod, isPeriodOpen, logout } = useApp();
  const navigate = useNavigate();

  if (!currentUser) return null;

  const menus = ROLE_MENUS[currentUser.role] || [];
  const unreadNotif = db.notifikasi.filter(
    (n) => n.id_user === currentUser.id_user && n.status_baca === 'belum_dibaca'
  ).length;

  const initials = currentUser.nama
    .replace(/^Dr\.\s+/i, '')
    .split(' ')
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFB] text-[#0F172A]">
      {/* Solid Institutional Green Sidebar (#0E4D53) */}
      <aside className="no-print w-[252px] shrink-0 bg-[#0E4D53] text-white flex flex-col justify-between px-4 py-5 sticky top-0 h-screen">
        <div className="space-y-6">
          <div className="px-1.5">
            <BrandLockup theme="dark" size="sm" />
          </div>

          <nav className="space-y-1">
            {menus.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center justify-between gap-2.5 px-3 py-2 rounded-[10px] text-[13px] transition-all ${
                      isActive
                        ? 'bg-white text-[#0E4D53] font-semibold shadow-sm'
                        : 'text-white/80 hover:text-white hover:bg-white/10 font-medium'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-[17px] h-[17px] shrink-0 ${isActive ? 'text-[#0E4D53]' : 'text-white/75'}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.showNotif && unreadNotif > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                            isActive ? 'bg-[#0E4D53] text-white' : 'bg-white/20 text-white'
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

        {/* Bottom Period Info & User Footer */}
        <div className="space-y-3">
          <div className="px-3 py-2.5 rounded-[10px] bg-white/[0.08] text-[11px]">
            <p className="font-semibold uppercase tracking-[0.08em] text-white/70">
              {activePeriod.semester} {activePeriod.tahun_ajaran}
            </p>
            <p className="text-white/95 font-medium mt-0.5">
              {isPeriodOpen ? 'Pendaftaran dibuka' : 'Pendaftaran ditutup'}
            </p>
          </div>

          <div className="pt-3 border-t border-white/15 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-white text-[#0E4D53] text-[11px] font-bold flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-white truncate">{currentUser.nama}</p>
                <p className="text-[11px] text-white/65 truncate">{currentUser.nomor_induk}</p>
              </div>
            </div>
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

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Slim Clean Top Utility Bar */}
        <header className="no-print h-14 bg-white border-b border-[#EAECF0] px-8 flex items-center justify-between gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-2.5 min-w-0">
            {eyebrow && (
              <span className="text-[11px] font-semibold tracking-[0.08em] uppercase text-[#64748B] truncate">
                {eyebrow}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <StatusBadge status={isPeriodOpen ? 'aktif' : 'tutup'} />
            {currentUser.role === 'mahasiswa' && (
              <NavLink
                to="/mahasiswa/riwayat"
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[#EAECF0] bg-white hover:border-[#CBD5E1] text-[12px] font-medium text-[#334155] transition-colors"
              >
                <Bell className="w-3.5 h-3.5 text-[#0E4D53]" />
                <span>{unreadNotif}</span>
              </NavLink>
            )}
            <div className="w-7 h-7 rounded-full bg-[#0E4D53] text-white text-[11px] font-semibold flex items-center justify-center">
              {initials}
            </div>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 px-8 py-7 max-w-[1280px] w-full mx-auto space-y-6">
          {/* Clean Editorial Page Heading inside Canvas (Northstar style) */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h1 className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[13px] text-[#64748B] mt-1">{subtitle}</p>
              )}
            </div>
            {headerRight && <div className="flex items-center gap-2 shrink-0">{headerRight}</div>}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
