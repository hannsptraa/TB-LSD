import React from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

const ACTION_LABELS = {
  ATUR_PERIODE: 'Pengaturan Periode',
  KIRIM_KRS: 'Pengajuan KRS',
  VERIFIKASI_KRS: 'Verifikasi KRS',
  TOLAK_KRS: 'Penolakan KRS',
  DAFTAR_SHIFT: 'Pendaftaran Shift',
  SETUJUI_TUKAR_SHIFT: 'Persetujuan Tukar Shift',
  TOLAK_TUKAR_SHIFT: 'Penolakan Tukar Shift'
};

export default function DasborKoordinatorPage() {
  const { db, shiftsWithQuota } = useApp();

  const pendingKrs = db.krs_semester.filter((k) => k.status === 'menunggu_verifikasi');
  const pendingSwaps = db.pengajuan_tukar_shift.filter((s) => s.status === 'menunggu');
  const fullShifts = shiftsWithQuota.filter((s) => s.sisa_kuota === 0);
  const totalQuota = shiftsWithQuota.reduce((sum, s) => sum + s.kuota, 0);
  const filledPct = totalQuota > 0 ? Math.round((db.pendaftaran_shift.length / totalQuota) * 100) : 0;
  const recentLogs = [...db.audit_logs]
    .sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id_log - a.id_log)
    .slice(0, 6);

  return (
    <AppShell
      eyebrow="Portal Koordinator · Dasbor"
      title="Dasbor Operasional Laboratorium"
      subtitle="Ringkasan antrian verifikasi KRS, permohonan tukar shift, dan keterisian kuota semester berjalan."
    >
      <div className="space-y-5">
        {/* 4 Crisp KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#475569]">Verifikasi KRS</span>
              <StatusBadge status={pendingKrs.length > 0 ? 'menunggu' : 'terverifikasi'} customLabel={pendingKrs.length > 0 ? 'Antrian' : 'Bersih'} />
            </div>
            <div>
              <p className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-none">
                {pendingKrs.length} Menunggu
              </p>
              <p className="text-[12px] text-[#64748B] mt-2">
                {db.krs_semester.filter((k) => k.status === 'terverifikasi').length} KRS terverifikasi
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#475569]">Tukar Shift</span>
              <StatusBadge status={pendingSwaps.length > 0 ? 'menunggu' : 'disetujui'} customLabel={pendingSwaps.length > 0 ? 'Pending' : 'Selesai'} />
            </div>
            <div>
              <p className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-none">
                {pendingSwaps.length} Menunggu
              </p>
              <p className="text-[12px] text-[#64748B] mt-2">
                {db.pengajuan_tukar_shift.length} total pengajuan
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#475569]">Peserta Terdaftar</span>
              <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#E6F4F1] text-[#0E4D53]">
                {filledPct}% terisi
              </span>
            </div>
            <div>
              <p className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-none">
                {db.pendaftaran_shift.length} Pendaftar
              </p>
              <p className="text-[12px] text-[#64748B] mt-2">
                Dari {shiftsWithQuota.length} shift aktif
              </p>
            </div>
          </div>

          <div className="bg-white border border-[#EAECF0] rounded-2xl p-5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#475569]">Shift Kuota Penuh</span>
              <StatusBadge status={fullShifts.length > 0 ? 'Penuh' : 'Tersedia'} customLabel={fullShifts.length > 0 ? `${fullShifts.length} Penuh` : 'Aman'} />
            </div>
            <div>
              <p className="text-[26px] font-bold tracking-tight text-[#0F172A] leading-none">
                {fullShifts.length} Shift
              </p>
              <p className="text-[12px] text-[#64748B] mt-2 truncate">
                {fullShifts.map((f) => `${f.kode_mp} Shift ${f.id_shift}`).join(', ') || 'Semua tersedia'}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Action Queue */}
          <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#0F172A]">Tugas Menunggu Tindakan</h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">Antrian verifikasi KRS dan permohonan tukar shift</p>
              </div>
              <Link to="/koordinator/verifikasi-krs" className="text-[12px] font-semibold text-[#0E4D53] hover:underline">
                Buka Antrian →
              </Link>
            </div>

            <div className="divide-y divide-[#F1F5F9]">
              {pendingKrs.map((k) => {
                const mhs = db.users.find((u) => u.id_user === k.id_user);
                return (
                  <div
                    key={k.id_krs}
                    className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B] mt-1.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                          Verifikasi KRS — {mhs?.nama} ({mhs?.nomor_induk})
                        </p>
                        <p className="text-[12px] text-[#64748B]">Menunggu pemeriksaan Koordinator</p>
                      </div>
                    </div>
                    <Link
                      to="/koordinator/verifikasi-krs"
                      className="px-3.5 py-1.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold shrink-0"
                    >
                      Periksa →
                    </Link>
                  </div>
                );
              })}

              {pendingSwaps.map((sw) => {
                const reg = db.pendaftaran_shift.find((p) => p.id_pendaftaran === sw.id_pendaftaran);
                const kmp = db.krs_praktikum.find((x) => x.id_krs_praktikum === reg?.id_krs_praktikum);
                const krs = db.krs_semester.find((x) => x.id_krs === kmp?.id_krs);
                const mhs = db.users.find((u) => u.id_user === krs?.id_user);
                return (
                  <div
                    key={sw.id_pengajuan}
                    className="py-3.5 first:pt-1 last:pb-1 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-sm bg-[#0E4D53] mt-1.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                          Tukar Shift — {mhs?.nama} ({mhs?.nomor_induk})
                        </p>
                        <p className="text-[12px] text-[#64748B] truncate">
                          Shift {sw.id_shift_asal} → Shift {sw.id_shift_tujuan} · {sw.alasan}
                        </p>
                      </div>
                    </div>
                    <Link
                      to="/koordinator/tukar-shift"
                      className="px-3.5 py-1.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold shrink-0"
                    >
                      Proses →
                    </Link>
                  </div>
                );
              })}

              {pendingKrs.length === 0 && pendingSwaps.length === 0 && (
                <div className="py-4 flex items-center justify-between">
                  <span className="text-[13px] text-[#64748B]">Seluruh antrian telah diproses.</span>
                  <StatusBadge status="terverifikasi" customLabel="Bersih" />
                </div>
              )}
            </div>
          </div>

          {/* Recent Audit Logs */}
          <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl p-6 shadow-[0_1px_2px_rgba(16,24,40,0.04)] space-y-4">
            <div>
              <h2 className="text-[16px] font-semibold text-[#0F172A]">Log Aktivitas Terbaru</h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">Rekam jejak operasional laboratorium</p>
            </div>
            <div className="divide-y divide-[#F1F5F9]">
              {recentLogs.map((log) => (
                <div key={log.id_log} className="py-3 first:pt-1 last:pb-1 space-y-0.5">
                  <p className="text-[11px] font-semibold text-[#0E4D53]">
                    {ACTION_LABELS[log.aksi] || log.aksi}
                  </p>
                  <p className="text-[12px] text-[#334155]">{log.keterangan}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
