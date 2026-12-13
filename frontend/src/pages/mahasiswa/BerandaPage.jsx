
import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock, ArrowRight } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp, isTimeOverlap } from '../../context/AppContext';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export default function BerandaPage() {
  const { currentUser } = useApp();

  const [dashboardData, setDashboardData] = useState({
    activePeriod: null,
    krs: null,
    shifts: [],
    pendingSwaps: []
  });

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const token = localStorage.getItem('jadwalprak_token');

        const headers = {
          Authorization: `Bearer ${token}`
        };

        const [pendaftaranResponse, tukarShiftResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/pendaftaran-shift/me`, {
            method: 'GET',
            headers
          }),
          fetch(`${API_BASE_URL}/tukar-shift/me`, {
            method: 'GET',
            headers
          })
        ]);

        const [pendaftaranResult, tukarShiftResult] = await Promise.all([
          pendaftaranResponse.json(),
          tukarShiftResponse.json()
        ]);

        if (!pendaftaranResponse.ok || !pendaftaranResult.success) {
          throw new Error(
            pendaftaranResult.message || 'Gagal mengambil data pendaftaran shift.'
          );
        }

        if (!tukarShiftResponse.ok || !tukarShiftResult.success) {
          throw new Error(
            tukarShiftResult.message || 'Gagal mengambil data tukar shift.'
          );
        }

        const pendaftaranData = pendaftaranResult.data;
        const tukarShiftData = tukarShiftResult.data;

        const pendingSwaps = (tukarShiftData?.registeredList || []).filter(
          (item) => item.pendingRequest !== null
        );

        setDashboardData({
          activePeriod: pendaftaranData?.activePeriod || null,
          krs: pendaftaranData?.krs || null,
          shifts: pendaftaranData?.shifts || [],
          pendingSwaps
        });

      } catch (error) {
        console.error('Fetch Dashboard Mahasiswa Error:', error);
      }
    };

    if (currentUser) {
      fetchDashboardData();
    }
  }, [currentUser]);

  const { activePeriod, krs, shifts, pendingSwaps } = dashboardData;

  const krsPraktikum = krs?.praktikum || [];
  const kuliah = krs?.jadwal_kuliah || [];

  const registeredItems = krsPraktikum.map((kp) => {
    const reg = kp.pendaftaran;
    const shift = reg
      ? shifts.find((s) => Number(s.id_shift) === Number(reg.id_shift))
      : null;

    return {
      kp,
      mp: kp,
      reg,
      shift
    };
  });

  const unregistered = registeredItems.filter((item) => !item.reg);
  const completedCount = registeredItems.filter((x) => x.reg).length;
  const totalCount = registeredItems.length;
  const progressPct = totalCount > 0
    ? Math.round((completedCount / totalCount) * 100)
    : 0;

  // Pick 1 recommended shift for the first unregistered praktikum
  const nextTarget = unregistered[0];

  const recommendedShift = nextTarget
    ? shifts.find(
      (s) =>
        Number(s.id_mp) === Number(nextTarget.mp.id_mp) &&
        Number(s.sisa_kuota) > 0 &&
        !kuliah.some(
          (k) =>
            k.hari === s.hari &&
            isTimeOverlap(
              s.jam_mulai,
              s.jam_selesai,
              k.jam_mulai,
              k.jam_selesai
            )
        )
    )
    : null;

  return (
    <AppShell
      eyebrow={`Portal Praktikan · ${activePeriod?.semester || '-'} ${activePeriod?.tahun_ajaran || ''}`}
      title={`Halo, ${currentUser?.nama || 'Mahasiswa'}`}
      subtitle="Pantau status KRS, tenggat pendaftaran, dan jadwal praktikum Anda minggu ini."
      headerRight={
        <Link
          to="/mahasiswa/shift"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold transition-colors"
        >
          <span>Pilih Shift</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }
    >
      <div className="space-y-5">
        {/* UC-15 Reminder Banner when there is an unregistered praktikum */}
        {unregistered.length > 0 && (
          <div className="p-4 rounded-2xl bg-white border border-[#EAECF0] border-[#FCD34D] shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-[#F59E0B] shrink-0 mt-0.5" />
              <div>
                <p className="text-[13px] font-semibold text-[#0F172A]">
                  Pengingat Tenggat: {unregistered.length} mata praktikum belum dipilih shift-nya
                </p>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Selesaikan pemilihan shift sebelum 14 Desember 2026 pukul 23:59 WIB.
                </p>
              </div>
            </div>
            <Link
              to="/mahasiswa/shift"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[10px] bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold shrink-0"
            >
              <span>Pilih Shift Sekarang</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* 3 Crisp KPI Cards (Northstar style: White cards, dark tabular numbers, subtle green bars) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#475569]">Status KRS Semester</span>
              {krs && <StatusBadge status={krs.status} />}
            </div>
            <div>
              <p className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-none">
                {krsPraktikum.length} Praktikum
              </p>
              <p className="text-[12px] text-[#64748B] mt-2">
                Terdaftar pada KRS {activePeriod?.semester || '-'} {activePeriod?.tahun_ajaran || ''}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#475569]">Progres Pilih Shift</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E6F4F1] text-[#0E4D53]">
                {progressPct}%
              </span>
            </div>
            <div>
              <div className="flex items-end justify-between gap-3">
                <p className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-none">
                  {completedCount}/{totalCount}
                </p>
                <div className="flex items-end gap-1 h-6">
                  {Array.from({ length: Math.max(totalCount, 4) }).map((_, idx) => (
                    <span
                      key={idx}
                      className={`w-1.5 rounded-sm ${idx < completedCount ? 'bg-[#0E4D53] h-6' : 'bg-[#E2E8F0] h-3'
                        }`}
                    />
                  ))}
                </div>
              </div>
              <p className="text-[12px] text-[#64748B] mt-2">
                {unregistered.length === 0
                  ? 'Seluruh praktikum sudah terjadwal'
                  : `Belum dipilih: ${unregistered.map((u) => u.mp.kode_mp).join(', ')}`}
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#475569]">Pengajuan Tukar Shift</span>
              <StatusBadge
                status={pendingSwaps.length > 0 ? 'menunggu' : 'terverifikasi'}
                customLabel={pendingSwaps.length > 0 ? 'Menunggu' : 'Selesai'}
              />
            </div>
            <div>
              <p className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-none">
                {pendingSwaps.length} Antrian
              </p>
              <p className="text-[12px] text-[#64748B] mt-2">
                {pendingSwaps.length > 0 ? 'Sedang ditinjau Koordinator' : 'Tidak ada antrian pengajuan'}
              </p>
            </div>
          </div>
        </div>

        {/* Main Content Grid (Clean White Cards with Dividers, No Nested Boxes) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0F172A]">
                  Status Praktikum Semester Berjalan
                </h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Ringkasan shift praktikum aktif yang terdaftar pada akun Anda
                </p>
              </div>
              <Link to="/mahasiswa/shift" className="text-[12px] font-semibold text-[#0E4D53] hover:underline shrink-0">
                Kelola Shift →
              </Link>
            </div>

            {/* Horizontal Segmented Progress Bar */}
            {totalCount > 0 && (
              <div className="h-2 w-full rounded-full bg-[#F1F5F9] overflow-hidden flex">
                <div
                  className="h-full bg-[#0E4D53] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}

            {recommendedShift && (
              <div className="p-4 rounded-xl bg-[#F8FAFB] border border-[#EAECF0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[13px] font-semibold text-[#0E4D53]">
                      Rekomendasi {nextTarget.mp.kode_mp}
                    </span>
                    <StatusBadge status="rekomendasi" />
                  </div>
                  <p className="text-[12px] text-[#334155] mt-1">
                    {recommendedShift.hari}, {recommendedShift.jam_mulai}–{recommendedShift.jam_selesai} WIB ·{' '}
                    {recommendedShift.nama_ruang} · Sisa {recommendedShift.sisa_kuota} kursi
                  </p>
                </div>
                <Link
                  to="/mahasiswa/shift"
                  className="px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold shrink-0 text-center"
                >
                  Pilih Shift
                </Link>
              </div>
            )}

            <div className="divide-y divide-[#F1F5F9]">
              {registeredItems.map(({ mp, shift }) => (
                <div key={mp.id_mp} className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-sm mt-1.5 shrink-0 ${shift ? 'bg-[#0E4D53]' : 'bg-[#CBD5E1]'
                        }`}
                    />
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                        {mp.kode_mp} · {mp.nama_mp}
                      </p>
                      <p className="text-[12px] text-[#64748B]">
                        {shift
                          ? `${shift.hari}, ${shift.jam_mulai}–${shift.jam_selesai} WIB · ${shift.nama_ruang}`
                          : 'Belum terdaftar pada jadwal shift'}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={shift ? 'terverifikasi' : 'menunggu'} customLabel={shift ? 'Terdaftar' : 'Belum Dipilih'} />
                </div>
              ))}
            </div>
          </div>

          {/* Right: Kuliah Schedule */}
          <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0F172A]">Jadwal Kuliah di KRS</h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Acuan deteksi bentrok otomatis
                </p>
              </div>
              <Link to="/mahasiswa/krs" className="text-[12px] font-semibold text-[#0E4D53] hover:underline shrink-0">
                Lihat KRS →
              </Link>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {kuliah.map((k) => (
                <div key={k.id_jadwal} className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-[#0E4D53] shrink-0" />
                    <p className="text-[13px] font-medium text-[#0F172A] truncate">{k.nama_mata_kuliah}</p>
                  </div>
                  <span className="text-[12px] font-mono text-[#64748B] shrink-0">
                    {k.hari} · {k.jam_mulai}–{k.jam_selesai}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
