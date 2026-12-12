import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function PersetujuanTukarPage() {
  const { db, shiftsWithQuota, processSwapDecision } = useApp();
  const [notes, setNotes] = useState({});
  const [feedback, setFeedback] = useState(null);

  const handleDecision = (id_pengajuan, approve) => {
    setFeedback(null);
    const res = processSwapDecision(id_pengajuan, approve, notes[id_pengajuan] || '');
    if (!res.ok) {
      setFeedback({ type: 'error', msg: res.error });
    } else {
      setFeedback({
        type: 'success',
        msg: approve
          ? 'Pertukaran shift disetujui dan kuota asal/tujuan telah diperbarui atomik.'
          : 'Pengajuan tukar shift ditolak dan notifikasi telah dikirim ke mahasiswa.'
      });
    }
  };

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · TUKAR SHIFT"
      title="Persetujuan Pertukaran Shift"
      subtitle="Tinjau alasan mahasiswa, pastikan kuota shift tujuan tersedia, lalu tetapkan keputusan."
    >
      <div className="space-y-5">
        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-[13px] ${
              feedback.type === 'error'
                ? 'bg-white border-[#EAECF0] border-[#FCA5A5] text-[#B91C1C]'
                : 'bg-white border-[#EAECF0] border-[#6EE7B7] text-[#047857]'
            }`}
          >
            {feedback.msg}
          </div>
        )}

        {db.pengajuan_tukar_shift.map((sw) => {
          const reg = db.pendaftaran_shift.find((p) => p.id_pendaftaran === sw.id_pendaftaran);
          const kmp = db.krs_praktikum.find((x) => x.id_krs_praktikum === reg?.id_krs_praktikum);
          const krs = db.krs_semester.find((x) => x.id_krs === kmp?.id_krs);
          const mhs = db.users.find((u) => u.id_user === krs?.id_user);
          const asal = shiftsWithQuota.find((s) => s.id_shift === sw.id_shift_asal);
          const tujuan = shiftsWithQuota.find((s) => s.id_shift === sw.id_shift_tujuan);

          return (
            <div key={sw.id_pengajuan} className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-[16px] font-bold text-[#0F172A]">
                    Pengajuan #{sw.id_pengajuan} · {mhs?.nama} ({mhs?.nomor_induk})
                  </h3>
                  <p className="text-[12px] text-[#64748B]">
                    {asal?.nama_mp} · Diajukan {sw.created_at}
                  </p>
                </div>
                <StatusBadge status={sw.status} />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">
                <div className="md:col-span-5 p-4 rounded-lg bg-white border border-[#EAECF0]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    SHIFT ASAL
                  </p>
                  <p className="text-[14px] font-bold text-[#0F172A] mt-0.5">
                    Shift {asal?.id_shift} — {asal?.hari}, {asal?.jam_mulai}–{asal?.jam_selesai}
                  </p>
                  <p className="text-[12px] text-[#64748B]">{asal?.nama_ruang}</p>
                </div>

                <div className="md:col-span-1 flex justify-center">
                  <ArrowRight className="w-5 h-5 text-[#0E4D53]" />
                </div>

                <div className="md:col-span-5 p-4 rounded-lg bg-white border border-[#0E4D53] border-[#0E4D53]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0E4D53]">
                    SHIFT TUJUAN DIMINTA
                  </p>
                  <p className="text-[14px] font-bold text-[#0E4D53] mt-0.5">
                    Shift {tujuan?.id_shift} — {tujuan?.hari}, {tujuan?.jam_mulai}–{tujuan?.jam_selesai}
                  </p>
                  <p className="text-[12px] text-[#047857] font-medium">
                    {tujuan?.nama_ruang} · Sisa {tujuan?.sisa_kuota} dari {tujuan?.kuota} kursi
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-lg bg-white border border-[#EAECF0]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  ALASAN MAHASISWA
                </p>
                <p className="text-[13px] text-[#0F172A] mt-0.5">“{sw.alasan}”</p>
              </div>

              {sw.status === 'menunggu' ? (
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <input
                    type="text"
                    value={notes[sw.id_pengajuan] || ''}
                    onChange={(e) => setNotes({ ...notes, [sw.id_pengajuan]: e.target.value })}
                    placeholder="Catatan keputusan Koordinator (wajib diisi bila menolak)..."
                    className="flex-1 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53]"
                  />
                  <button
                    type="button"
                    onClick={() => handleDecision(sw.id_pengajuan, false)}
                    className="px-4 py-2 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-[13px] font-semibold shrink-0"
                  >
                    Tolak
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision(sw.id_pengajuan, true)}
                    className="px-4 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold shrink-0"
                  >
                    Setujui & Pindahkan Shift
                  </button>
                </div>
              ) : (
                <p className="text-[12px] text-[#64748B]">
                  Catatan keputusan: <span className="text-[#0F172A] font-medium">{sw.catatan_keputusan}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
