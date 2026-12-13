
import React, { useEffect, useState } from 'react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export default function RekapPemerataanPage() {
  const [rekap, setRekap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    const fetchRekapPemerataan = async () => {
      try {
        setLoading(true);
        setError('');

        const token = localStorage.getItem('jadwalprak_token');

        if (!token) {
          throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
        }

        const response = await fetch(
          `${API_BASE_URL}/laporan/pemerataan-shift`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        const result = await response.json().catch(() => null);

        if (!response.ok || !result?.success) {
          throw new Error(
            result?.message || 'Gagal mengambil data rekap pemerataan shift.'
          );
        }

        setRekap(result.data);

      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Fetch Rekap Pemerataan Error:', err);
          setError(err.message || 'Terjadi kesalahan saat mengambil data.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    fetchRekapPemerataan();

    return () => controller.abort();
  }, []);

  const shifts = Array.isArray(rekap?.shifts) ? rekap.shifts : [];

  const totalKuota = shifts.reduce(
    (sum, s) => sum + Number(s.kuota || 0),
    0
  );

  const totalTerisi = shifts.reduce(
    (sum, s) => sum + Number(s.terisi || 0),
    0
  );

  const fullCount = shifts.filter(
    (s) => Number(s.sisa_kuota) === 0
  ).length;

  const pctTotal = totalKuota > 0
    ? Math.round((totalTerisi / totalKuota) * 100)
    : 0;

  const totalRuang = new Set(
    shifts.map((s) => s.nama_ruang).filter(Boolean)
  ).size;

  return (
    <AppShell
      eyebrow="PORTAL KEPALA LAB · HANYA-BACA"
      title="Rekap Pemerataan Praktikan per Shift"
      subtitle="Pantau tingkat keterisian kursi seluruh shift praktikum secara langsung. Halaman ini bersifat pemantauan (tanpa ubah/hapus)."
    >
      <div className="space-y-6">

        {loading && (
          <p className="text-sm text-[#64748B]">
            Memuat data rekap pemerataan shift...
          </p>
        )}

        {!loading && error && (
          <p className="text-sm text-red-600">
            {error}
          </p>
        )}

        {!loading && !error && rekap?.activePeriodWarning && (
          <p className="text-sm text-[#B45309]">
            {rekap.activePeriodWarning}
          </p>
        )}

        {!loading && !error && !rekap?.activePeriodWarning && shifts.length === 0 && (
          <p className="text-sm text-[#64748B]">
            Belum ada data shift pada periode aktif.
          </p>
        )}

        {!loading && !error && !rekap?.activePeriodWarning && shifts.length > 0 && (
          <>
            {/* Ringkasan Statistik */}
            <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">

              <div className="p-5">
                <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#64748B]">
                  TOTAL SHIFT AKTIF
                </p>
                <p className="text-[20px] font-bold text-[#0F172A] mt-1">
                  {shifts.length} Shift
                </p>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Tersebar di {totalRuang} ruang laboratorium
                </p>
              </div>

              <div className="p-5">
                <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#64748B]">
                  TOTAL KURSI TERISI
                </p>
                <p className="text-[20px] font-bold text-[#0E4D53] mt-1">
                  {totalTerisi} / {totalKuota} Kursi
                </p>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Keterisian rata-rata {pctTotal}% saat ini
                </p>
              </div>

              <div className="p-5">
                <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#64748B]">
                  SHIFT SUDAH PENUH
                </p>
                <p className="text-[20px] font-bold text-[#B91C1C] mt-1">
                  {fullCount} Shift
                </p>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Otomatis terkunci oleh sistem
                </p>
              </div>

            </div>

            {/* Distribusi Keterisian */}
            <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-4">

              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                Distribusi Keterisian per Jadwal Shift
              </h2>

              <div className="space-y-3">
                {shifts.map((s) => {
                  const kuota = Number(s.kuota || 0);
                  const terisi = Number(s.terisi || 0);

                  const pct = kuota > 0
                    ? Math.min(100, Math.round((terisi / kuota) * 100))
                    : 0;

                  const isFull = Number(s.sisa_kuota) === 0;

                  return (
                    <div
                      key={s.id_shift}
                      className="p-4 rounded-lg bg-white border border-[#EAECF0] space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">

                        <p className="text-[13px] font-semibold text-[#0F172A]">
                          {s.nama_mp} — Shift {s.id_shift} ({s.hari}, {s.jam_mulai}–{s.jam_selesai}) · {s.nama_ruang}
                        </p>

                        <div className="flex items-center gap-3">
                          <span className="text-[12px] font-medium text-[#64748B]">
                            {terisi} dari {kuota} kursi terisi
                          </span>

                          <StatusBadge status={s.status_shift} />
                        </div>

                      </div>

                      <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all ${isFull ? 'bg-[#EF4444]' : 'bg-[#14B8A6]'
                            }`}
                          style={{ width: `${Math.max(pct, 3)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

            </div>
          </>
        )}

      </div>
    </AppShell>
  );
}
