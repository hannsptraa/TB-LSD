import React from 'react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function RiwayatNotifikasiPage() {
  const { currentUser, db, activePeriod, shiftsWithQuota, markAllNotifRead } = useApp();

  const krs = db.krs_semester.find(
    (k) => k.id_user === currentUser.id_user && k.id_periode === activePeriod.id_periode
  );
  const krsMpIds = krs
    ? db.krs_praktikum.filter((kp) => kp.id_krs === krs.id_krs).map((kp) => kp.id_krs_praktikum)
    : [];
  const myRegs = db.pendaftaran_shift.filter((p) => krsMpIds.includes(p.id_krs_praktikum));
  const myRegIds = myRegs.map((r) => r.id_pendaftaran);
  const mySwaps = db.pengajuan_tukar_shift.filter((sw) => myRegIds.includes(sw.id_pendaftaran));
  const myNotifs = db.notifikasi.filter((n) => n.id_user === currentUser.id_user);

  const shiftLabel = (id_shift) => {
    const s = shiftsWithQuota.find((x) => x.id_shift === id_shift);
    return s ? `${s.kode_mp} Shift ${s.id_shift} (${s.hari} ${s.jam_mulai})` : `Shift ${id_shift}`;
  };

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · RIWAYAT & NOTIFIKASI"
      title="Riwayat Aktivitas & Pusat Notifikasi"
      subtitle="Lacak seluruh pendaftaran shift, keputusan tukar shift, dan pemberitahuan terbaru dari laboratorium."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: History Table (UC-11) */}
        <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EAECF0]">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Riwayat Pendaftaran & Pengajuan Tukar Shift
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-4 py-2.5">Waktu</th>
                  <th className="px-4 py-2.5">Aktivitas</th>
                  <th className="px-4 py-2.5">Rincian</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-[12px]">
                {mySwaps.map((sw) => (
                  <tr key={`sw-${sw.id_pengajuan}`} className="bg-white">
                    <td className="px-4 py-3 text-[#64748B] whitespace-nowrap">{sw.created_at}</td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">Ajukan Tukar Shift</td>
                    <td className="px-4 py-3">
                      <p className="text-[#0F172A]">
                        {shiftLabel(sw.id_shift_asal)} → {shiftLabel(sw.id_shift_tujuan)}
                      </p>
                      {sw.catatan_keputusan && (
                        <p className="text-[11px] text-[#64748B] mt-0.5">{sw.catatan_keputusan}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={sw.status} />
                    </td>
                  </tr>
                ))}
                {myRegs.map((rg) => (
                  <tr key={`rg-${rg.id_pendaftaran}`} className="bg-white">
                    <td className="px-4 py-3 text-[#64748B] whitespace-nowrap">{rg.created_at}</td>
                    <td className="px-4 py-3 font-semibold text-[#0F172A]">Daftar Shift Awal</td>
                    <td className="px-4 py-3 text-[#0F172A]">{shiftLabel(rg.id_shift)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status="disetujui" customLabel="Tercatat" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right: Notification Center (UC-10) */}
        <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Pusat Notifikasi</h2>
            <button
              type="button"
              onClick={() => markAllNotifRead(currentUser.id_user)}
              className="text-[12px] font-semibold text-[#0E4D53] hover:underline"
            >
              Tandai semua dibaca
            </button>
          </div>

          <div className="space-y-2.5">
            {myNotifs.map((n) => {
              const unread = n.status_baca === 'belum_dibaca';
              return (
                <div
                  key={n.id_notifikasi}
                  className={`p-3.5 rounded-lg border ${
                    unread ? 'bg-white border-[#0E4D53] border-[#0E4D53]' : 'bg-white border-[#EAECF0]'
                  }`}
                >
                  <div className="flex items-start gap-2">
                    {unread && <span className="w-2 h-2 rounded-full bg-[#14B8A6] mt-1.5 shrink-0" />}
                    <div className="space-y-1">
                      <p className={`text-[12px] ${unread ? 'font-medium text-[#0F172A]' : 'text-[#64748B]'}`}>
                        {n.pesan}
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">{n.created_at}</p>
                    </div>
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
