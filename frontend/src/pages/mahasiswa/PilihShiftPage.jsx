import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp, isTimeOverlap } from '../../context/AppContext';

export default function PilihShiftPage() {
  const { currentUser, db, activePeriod, isPeriodOpen, shiftsWithQuota, registerShift } = useApp();
  const navigate = useNavigate();

  const krs = db.krs_semester.find(
    (k) => k.id_user === currentUser.id_user && k.id_periode === activePeriod.id_periode
  );
  const krsPraktikum = krs ? db.krs_praktikum.filter((kp) => kp.id_krs === krs.id_krs) : [];
  const kuliah = krs ? db.jadwal_kuliah_krs.filter((j) => j.id_krs === krs.id_krs) : [];

  const [activeMpId, setActiveMpId] = useState(krsPraktikum[0]?.id_mp || 1);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [feedback, setFeedback] = useState(null);

  const activeKrsMp = krsPraktikum.find((kp) => kp.id_mp === activeMpId);
  const existingReg = activeKrsMp
    ? db.pendaftaran_shift.find((p) => p.id_krs_praktikum === activeKrsMp.id_krs_praktikum)
    : null;

  const otherRegisteredShifts = krsPraktikum
    .filter((kp) => kp.id_mp !== activeMpId)
    .map((kp) => {
      const reg = db.pendaftaran_shift.find((p) => p.id_krs_praktikum === kp.id_krs_praktikum);
      return reg ? shiftsWithQuota.find((s) => s.id_shift === reg.id_shift) : null;
    })
    .filter(Boolean);

  const shiftsForCourse = shiftsWithQuota
    .filter((s) => s.id_mp === activeMpId)
    .map((s) => {
      const kuliahClash = kuliah.find(
        (k) => k.hari === s.hari && isTimeOverlap(s.jam_mulai, s.jam_selesai, k.jam_mulai, k.jam_selesai)
      );
      const shiftClash = otherRegisteredShifts.find(
        (os) => os.hari === s.hari && isTimeOverlap(s.jam_mulai, s.jam_selesai, os.jam_mulai, os.jam_selesai)
      );
      const clash = kuliahClash
        ? { label: `kuliah ${kuliahClash.nama_mata_kuliah} (${kuliahClash.jam_mulai}–${kuliahClash.jam_selesai})` }
        : shiftClash
        ? { label: `shift ${shiftClash.nama_mp} (${shiftClash.jam_mulai}–${shiftClash.jam_selesai})` }
        : null;
      const isRecommended = !clash && s.sisa_kuota > 0;
      return { ...s, clash, isRecommended };
    });

  const handleConfirmRegister = () => {
    if (!activeKrsMp || !confirmTarget) return;
    const res = registerShift(activeKrsMp.id_krs_praktikum, confirmTarget.id_shift);
    setConfirmTarget(null);
    if (!res.ok) {
      setFeedback({ type: 'error', msg: res.error });
    } else {
      navigate('/mahasiswa/jadwal');
    }
  };

  if (!krs || krs.status !== 'terverifikasi') {
    return (
      <AppShell
        eyebrow="Portal Praktikan · Pemilihan Shift"
        title="Pemilihan Shift Praktikum"
        subtitle="KRS Anda harus terverifikasi terlebih dahulu sebelum memilih jadwal shift."
      >
        <div className="p-5 rounded-2xl bg-white border border-[#FCD34D] flex items-center gap-3 text-[13px] text-[#0F172A] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <AlertCircle className="w-5 h-5 text-[#F59E0B] shrink-0" />
          <span>Silakan lengkapi Data KRS dan tunggu verifikasi Koordinator Asisten.</span>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell
      eyebrow="Portal Praktikan · Pemilihan Shift"
      title="Pemilihan Shift Praktikum"
      subtitle="Pilih satu jadwal shift yang bebas bentrok untuk setiap mata praktikum pada KRS Anda."
      headerRight={<StatusBadge status="terverifikasi" />}
    >
      <div className="space-y-5">
        {feedback && (
          <div className="p-3.5 rounded-2xl bg-white border border-[#FCA5A5] text-[13px] text-[#B91C1C]">
            {feedback.msg}
          </div>
        )}

        {/* Clean Underline Course Tabs */}
        <div className="border-b border-[#EAECF0] flex flex-wrap gap-6">
          {krsPraktikum.map((kp) => {
            const mp = db.mata_praktikum.find((m) => m.id_mp === kp.id_mp);
            const reg = db.pendaftaran_shift.find((p) => p.id_krs_praktikum === kp.id_krs_praktikum);
            const isAct = kp.id_mp === activeMpId;
            return (
              <button
                key={kp.id_mp}
                type="button"
                onClick={() => setActiveMpId(kp.id_mp)}
                className={`pb-3 text-[13px] border-b-2 transition-colors flex items-center gap-2 ${
                  isAct
                    ? 'border-[#0E4D53] text-[#0E4D53] font-semibold'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A] font-medium'
                }`}
              >
                <span>{mp?.nama_mp}</span>
                <span className="text-[11px] font-normal text-[#94A3B8]">
                  {reg ? '· Terdaftar' : '· Belum dipilih'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Single Clean Shift Table Card */}
        <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">Daftar Jadwal Shift</h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                {existingReg
                  ? `Anda sudah terdaftar pada Shift ${existingReg.id_shift} untuk mata praktikum ini.`
                  : 'Shift berlabel Rekomendasi aman dari seluruh jadwal kuliah & praktikum Anda.'}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EAECF0] text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-6 py-3">Shift</th>
                  <th className="px-4 py-3">Hari & Waktu</th>
                  <th className="px-4 py-3">Ruang Lab</th>
                  <th className="px-4 py-3">Kuota</th>
                  <th className="px-4 py-3">Kesesuaian Jadwal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-[13px]">
                {shiftsForCourse.map((s) => {
                  const isSelectedShift = existingReg?.id_shift === s.id_shift;
                  const canPick = isPeriodOpen && !existingReg && s.sisa_kuota > 0 && !s.clash;
                  return (
                    <tr key={s.id_shift} className="bg-white hover:bg-[#F8FAFB] transition-colors">
                      <td className="px-6 py-3.5 font-semibold text-[#0F172A]">Shift {s.id_shift}</td>
                      <td className="px-4 py-3.5 text-[#334155]">
                        {s.hari}, {s.jam_mulai} – {s.jam_selesai} WIB
                      </td>
                      <td className="px-4 py-3.5 text-[#64748B]">{s.nama_ruang}</td>
                      <td className="px-4 py-3.5 font-mono text-[12px] text-[#334155]">
                        {s.terisi}/{s.kuota}
                      </td>
                      <td className="px-4 py-3.5 text-[12px] text-[#64748B]">
                        {s.clash
                          ? `Bentrok ${s.clash.label}`
                          : s.sisa_kuota === 0
                          ? 'Kuota penuh'
                          : 'Bebas bentrok'}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge
                          status={s.sisa_kuota === 0 ? 'Penuh' : s.clash ? 'bentrok' : 'rekomendasi'}
                        />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        {isSelectedShift ? (
                          <span className="inline-flex items-center px-3 py-1.5 rounded-lg bg-[#E6F4F1] text-[#0E4D53] text-[12px] font-semibold">
                            Terdaftar
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={!canPick}
                            onClick={() => setConfirmTarget(s)}
                            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${
                              canPick
                                ? 'bg-[#0E4D53] hover:bg-[#09383C] text-white'
                                : 'bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed'
                            }`}
                          >
                            {s.clash ? 'Bentrok' : s.sisa_kuota === 0 ? 'Penuh' : 'Pilih'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Confirmation Modal (HF-06 — Step 3/3 NFR-04) */}
      {confirmTarget && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">
          <div className="bg-white border border-[#EAECF0] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-lg">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-bold text-[#0F172A]">Konfirmasi Pendaftaran Shift</h3>
              <StatusBadge status={confirmTarget.isRecommended ? 'rekomendasi' : 'Tersedia'} />
            </div>

            <div className="divide-y divide-[#F1F5F9] border-y border-[#EAECF0] text-[13px]">
              <div className="py-2.5 flex justify-between">
                <span className="text-[#64748B]">Mata Praktikum</span>
                <span className="font-semibold text-[#0F172A]">{confirmTarget.nama_mp}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#64748B]">Jadwal Shift</span>
                <span className="font-semibold text-[#0E4D53]">
                  Shift {confirmTarget.id_shift} · {confirmTarget.hari}, {confirmTarget.jam_mulai}–{confirmTarget.jam_selesai}
                </span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#64748B]">Ruang Lab</span>
                <span className="font-semibold text-[#0F172A]">{confirmTarget.nama_ruang}</span>
              </div>
              <div className="py-2.5 flex justify-between">
                <span className="text-[#64748B]">Sisa Kuota</span>
                <span className="font-semibold text-[#0F172A]">
                  {confirmTarget.sisa_kuota} dari {confirmTarget.kuota} kursi
                </span>
              </div>
            </div>

            <p className="text-[12px] text-[#64748B]">
              Setiap mahasiswa hanya dapat memilih 1 shift per mata praktikum. Perubahan jadwal setelah
              mendaftar memerlukan persetujuan Koordinator Asisten.
            </p>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-[13px] font-medium text-[#334155] hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmRegister}
                className="px-4 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold"
              >
                Konfirmasi Daftar Shift
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
