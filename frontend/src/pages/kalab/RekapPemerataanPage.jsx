import React from 'react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function RekapPemerataanPage() {
  const { shiftsWithQuota } = useApp();

  const totalKuota = shiftsWithQuota.reduce((sum, s) => sum + s.kuota, 0);
  const totalTerisi = shiftsWithQuota.reduce((sum, s) => sum + s.terisi, 0);
  const fullCount = shiftsWithQuota.filter((s) => s.sisa_kuota === 0).length;
  const pctTotal = totalKuota > 0 ? Math.round((totalTerisi / totalKuota) * 100) : 0;

  return (
    <AppShell
      eyebrow="PORTAL KEPALA LAB · HANYA-BACA"
      title="Rekap Pemerataan Praktikan per Shift"
      subtitle="Pantau tingkat keterisian kursi seluruh shift praktikum secara langsung. Halaman ini bersifat pemantauan (tanpa ubah/hapus)."
    >
      <div className="space-y-6">
        {/* Inline 3-Column Stat Bar */}
        <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E8F0]">
          <div className="p-5">
            <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#64748B]">
              TOTAL SHIFT AKTIF
            </p>
            <p className="text-[20px] font-bold text-[#0F172A] mt-1">{shiftsWithQuota.length} Shift</p>
            <p className="text-[12px] text-[#64748B] mt-0.5">Tersebar di 3 ruang laboratorium</p>
          </div>
          <div className="p-5">
            <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#64748B]">
              TOTAL KURSI TERISI
            </p>
            <p className="text-[20px] font-bold text-[#0E4D53] mt-1">
              {totalTerisi} / {totalKuota} Kursi
            </p>
            <p className="text-[12px] text-[#64748B] mt-0.5">Keterisian rata-rata {pctTotal}% saat ini</p>
          </div>
          <div className="p-5">
            <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#64748B]">
              SHIFT SUDAH PENUH
            </p>
            <p className="text-[20px] font-bold text-[#B91C1C] mt-1">{fullCount} Shift</p>
            <p className="text-[12px] text-[#64748B] mt-0.5">Otomatis terkunci oleh sistem</p>
          </div>
        </div>

        {/* Distribution Bars */}
        <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-4">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            Distribusi Keterisian per Jadwal Shift
          </h2>
          <div className="space-y-3">
            {shiftsWithQuota.map((s) => {
              const pct = s.kuota > 0 ? Math.min(100, Math.round((s.terisi / s.kuota) * 100)) : 0;
              return (
                <div key={s.id_shift} className="p-4 rounded-lg bg-white border border-[#EAECF0] space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-[#0F172A]">
                      {s.nama_mp} — Shift {s.id_shift} ({s.hari}, {s.jam_mulai}–{s.jam_selesai}) · {s.nama_ruang}
                    </p>
                    <div className="flex items-center gap-3">
                      <span className="text-[12px] font-medium text-[#64748B]">
                        {s.terisi} dari {s.kuota} kursi terisi
                      </span>
                      <StatusBadge status={s.status_shift} />
                    </div>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#E2E8F0] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        s.sisa_kuota === 0 ? 'bg-[#EF4444]' : 'bg-[#14B8A6]'
                      }`}
                      style={{ width: `${Math.max(pct, 3)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
