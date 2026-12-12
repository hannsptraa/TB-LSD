import React, { useState } from 'react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function VerifikasiKrsPage() {
  const { db, processKrsVerification } = useApp();
  const [selectedId, setSelectedId] = useState(
    db.krs_semester.find((k) => k.status === 'menunggu_verifikasi')?.id_krs || db.krs_semester[0]?.id_krs
  );
  const [catatan, setCatatan] = useState('');
  const [feedback, setFeedback] = useState(null);

  const selectedKrs = db.krs_semester.find((k) => k.id_krs === selectedId) || db.krs_semester[0];
  const mhs = db.users.find((u) => u.id_user === selectedKrs?.id_user);
  const mps = selectedKrs
    ? db.krs_praktikum
        .filter((kp) => kp.id_krs === selectedKrs.id_krs)
        .map((kp) => db.mata_praktikum.find((m) => m.id_mp === kp.id_mp))
        .filter(Boolean)
    : [];
  const kuliah = selectedKrs
    ? db.jadwal_kuliah_krs.filter((j) => j.id_krs === selectedKrs.id_krs)
    : [];

  const handleAction = (approve) => {
    setFeedback(null);
    const res = processKrsVerification(selectedKrs.id_krs, approve, catatan);
    if (!res.ok) {
      setFeedback({ type: 'error', msg: res.error });
    } else {
      setCatatan('');
      setFeedback({
        type: 'success',
        msg: approve
          ? `KRS ${mhs?.nama} berhasil diverifikasi.`
          : `KRS ${mhs?.nama} ditolak dengan catatan perbaikan.`
      });
    }
  };

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · VERIFIKASI KRS"
      title="Verifikasi Data KRS Mahasiswa"
      subtitle="Cocokkan mata praktikum dan jadwal kuliah mahasiswa dengan daftar kelas resmi sebelum menyetujui."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Queue */}
        <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EAECF0]">
            <h2 className="text-[14px] font-semibold text-[#0F172A]">
              Daftar Pengajuan KRS ({db.krs_semester.length} Mahasiswa)
            </h2>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {db.krs_semester.map((k) => {
              const u = db.users.find((x) => x.id_user === k.id_user);
              const mpCount = db.krs_praktikum.filter((kp) => kp.id_krs === k.id_krs).length;
              const isAct = k.id_krs === selectedKrs?.id_krs;
              return (
                <button
                  key={k.id_krs}
                  type="button"
                  onClick={() => {
                    setSelectedId(k.id_krs);
                    setCatatan(k.catatan_verifikasi || '');
                    setFeedback(null);
                  }}
                  className={`w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 transition ${
                    isAct ? 'bg-white border-[#0E4D53]' : 'bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#0F172A] truncate">{u?.nama}</p>
                    <p className="text-[12px] text-[#64748B]">
                      {u?.nomor_induk} · {mpCount} praktikum
                    </p>
                  </div>
                  <StatusBadge status={k.status} />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Detail */}
        <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-5">
          {selectedKrs && (
            <>
              <div className="flex items-start justify-between gap-4 border-b border-[#EAECF0] pb-4">
                <div>
                  <h3 className="text-[18px] font-bold text-[#0F172A]">
                    {mhs?.nama} — NIM {mhs?.nomor_induk}
                  </h3>
                  <p className="text-[12px] text-[#64748B]">Dikirim pada {selectedKrs.created_at}</p>
                </div>
                <StatusBadge status={selectedKrs.status} />
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-lg border text-[12px] ${
                    feedback.type === 'error'
                      ? 'bg-white border-[#EAECF0] border-[#FCA5A5] text-[#B91C1C]'
                      : 'bg-white border-[#EAECF0] border-[#6EE7B7] text-[#047857]'
                  }`}
                >
                  {feedback.msg}
                </div>
              )}

              <div className="p-4 rounded-lg bg-white border border-[#EAECF0] border-[#0E4D53] space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0E4D53]">
                  MATA PRAKTIKUM DIAJUKAN
                </p>
                {mps.map((m) => (
                  <p key={m.id_mp} className="text-[13px] font-semibold text-[#0F172A]">
                    • {m.kode_mp} — {m.nama_mp}
                  </p>
                ))}
              </div>

              <div className="p-4 rounded-lg bg-white border border-[#EAECF0] space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  JADWAL KULIAH REGULER TERCATAT
                </p>
                {kuliah.map((j) => (
                  <p key={j.id_jadwal} className="text-[13px] text-[#0F172A]">
                    • <span className="font-medium">{j.nama_mata_kuliah}</span> — {j.hari}, {j.jam_mulai}–{j.jam_selesai} WIB
                  </p>
                ))}
              </div>

              <div className="space-y-1.5">
                <label className="block text-[12px] font-medium text-[#0F172A]">
                  Catatan Pemeriksaan (Wajib diisi bila menolak KRS)
                </label>
                <textarea
                  rows={3}
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  placeholder="Tulis catatan verifikasi atau alasan penolakan..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleAction(false)}
                  className="px-4 py-2.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-[13px] font-semibold"
                >
                  Tolak & Minta Perbaikan
                </button>
                <button
                  type="button"
                  onClick={() => handleAction(true)}
                  className="px-4 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold"
                >
                  Setujui & Verifikasi KRS
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}
