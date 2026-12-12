import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp, isTimeOverlap } from '../../context/AppContext';

export default function TukarShiftPage() {
  const { currentUser, db, activePeriod, isPeriodOpen, shiftsWithQuota, requestSwapShift } = useApp();
  const navigate = useNavigate();

  const krs = db.krs_semester.find(
    (k) => k.id_user === currentUser.id_user && k.id_periode === activePeriod.id_periode
  );
  const krsPraktikum = krs ? db.krs_praktikum.filter((kp) => kp.id_krs === krs.id_krs) : [];
  const kuliah = krs ? db.jadwal_kuliah_krs.filter((j) => j.id_krs === krs.id_krs) : [];

  const registeredList = krsPraktikum
    .map((kp) => {
      const reg = db.pendaftaran_shift.find((p) => p.id_krs_praktikum === kp.id_krs_praktikum);
      const shift = reg ? shiftsWithQuota.find((s) => s.id_shift === reg.id_shift) : null;
      return shift ? { reg, shift } : null;
    })
    .filter(Boolean);

  const [selectedRegId, setSelectedRegId] = useState(registeredList[0]?.reg.id_pendaftaran || null);
  const currentPair = registeredList.find((x) => x.reg.id_pendaftaran === selectedRegId) || registeredList[0];

  const candidateTargets = currentPair
    ? shiftsWithQuota
        .filter((s) => s.id_mp === currentPair.shift.id_mp && s.id_shift !== currentPair.shift.id_shift)
        .map((s) => {
          const kuliahClash = kuliah.find(
            (k) => k.hari === s.hari && isTimeOverlap(s.jam_mulai, s.jam_selesai, k.jam_mulai, k.jam_selesai)
          );
          const otherShiftClash = registeredList
            .filter((x) => x.reg.id_pendaftaran !== currentPair.reg.id_pendaftaran)
            .map((x) => x.shift)
            .find((os) => os.hari === s.hari && isTimeOverlap(s.jam_mulai, s.jam_selesai, os.jam_mulai, os.jam_selesai));
          const clash = kuliahClash
            ? `${kuliahClash.nama_mata_kuliah} (${kuliahClash.jam_mulai}–${kuliahClash.jam_selesai})`
            : otherShiftClash
            ? `Shift ${otherShiftClash.nama_mp} (${otherShiftClash.jam_mulai}–${otherShiftClash.jam_selesai})`
            : null;
          return { ...s, clash, eligible: !clash && s.sisa_kuota > 0 };
        })
    : [];

  const [targetShiftId, setTargetShiftId] = useState(
    candidateTargets.find((t) => t.eligible)?.id_shift || null
  );
  const [alasan, setAlasan] = useState('');
  const [feedback, setFeedback] = useState(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!currentPair || !targetShiftId) {
      setFeedback({ type: 'error', msg: 'Pilih shift tujuan yang tersedia dan bebas bentrok.' });
      return;
    }
    const res = requestSwapShift(
      currentPair.reg.id_pendaftaran,
      currentPair.shift.id_shift,
      targetShiftId,
      alasan
    );
    if (!res.ok) {
      setFeedback({ type: 'error', msg: res.error });
    } else {
      navigate('/mahasiswa/riwayat');
    }
  };

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · TUKAR SHIFT"
      title="Ajukan Pertukaran Shift Praktikum"
      subtitle="Shift asal Anda tetap aktif hingga Koordinator Asisten menyetujui pengajuan pertukaran."
    >
      {!isPeriodOpen && (
        <div className="mb-5 p-4 rounded-2xl bg-white border border-[#EAECF0] border-[#FCA5A5] flex items-center gap-3 text-[13px] text-[#B91C1C]">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <span>Masa pendaftaran sedang ditutup. Pengajuan tukar shift tidak dapat dikirim saat ini.</span>
        </div>
      )}

      {registeredList.length === 0 ? (
        <div className="p-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] text-[13px] text-[#64748B]">
          Anda belum memiliki shift praktikum terdaftar untuk ditukar.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-5">
            <div className="space-y-2">
              <label className="block text-[14px] font-semibold text-[#0F172A]">
                1. Shift Terdaftar yang Ingin Ditukar
              </label>
              <div className="space-y-2">
                {registeredList.map(({ reg, shift }) => {
                  const isAct = reg.id_pendaftaran === currentPair?.reg.id_pendaftaran;
                  return (
                    <button
                      key={reg.id_pendaftaran}
                      type="button"
                      onClick={() => {
                        setSelectedRegId(reg.id_pendaftaran);
                        setTargetShiftId(null);
                      }}
                      className={`w-full p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 ${
                        isAct ? 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]' : 'bg-white border-[#EAECF0]'
                      }`}
                    >
                      <div>
                        <p className="text-[13px] font-semibold text-[#0F172A]">
                          {shift.nama_mp} — Shift {shift.id_shift}
                        </p>
                        <p className="text-[12px] text-[#64748B]">
                          {shift.hari}, {shift.jam_mulai}–{shift.jam_selesai} WIB · {shift.nama_ruang}
                        </p>
                      </div>
                      <StatusBadge status="terverifikasi" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-[14px] font-semibold text-[#0F172A]">
                2. Pilih Shift Tujuan
              </label>
              <div className="space-y-2">
                {candidateTargets.map((t) => {
                  const isSel = t.id_shift === targetShiftId;
                  return (
                    <button
                      key={t.id_shift}
                      type="button"
                      disabled={!t.eligible}
                      onClick={() => setTargetShiftId(t.id_shift)}
                      className={`w-full p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 transition ${
                        !t.eligible
                          ? 'bg-white border-[#EAECF0] opacity-60 cursor-not-allowed'
                          : isSel
                          ? 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]'
                          : 'bg-white border-[#EAECF0] hover:bg-slate-50'
                      }`}
                    >
                      <div>
                        <p className="text-[13px] font-semibold text-[#0F172A]">
                          Shift {t.id_shift} — {t.hari}, {t.jam_mulai}–{t.jam_selesai} WIB · {t.nama_ruang}
                        </p>
                        <p className={`text-[12px] ${t.clash ? 'text-[#B91C1C]' : 'text-[#64748B]'}`}>
                          {t.clash
                            ? `Bentrok dengan ${t.clash}`
                            : `Sisa ${t.sisa_kuota} dari ${t.kuota} kursi · Bebas bentrok`}
                        </p>
                      </div>
                      <StatusBadge status={t.clash ? 'bentrok' : t.sisa_kuota === 0 ? 'Penuh' : 'Tersedia'} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#0F172A]">3. Alasan Pertukaran Shift</h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Sertakan alasan akademik atau perubahan jadwal resmi agar dapat ditinjau Koordinator.
                </p>
              </div>

              {feedback && (
                <div className="p-3 rounded-lg bg-white border border-[#EAECF0] border-[#FCA5A5] text-[12px] text-[#B91C1C]">
                  {feedback.msg}
                </div>
              )}

              <textarea
                rows={4}
                value={alasan}
                onChange={(e) => setAlasan(e.target.value)}
                placeholder="Contoh: Ada jadwal kuliah pengganti tambahan pada Rabu pagi..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53]"
              />

              <div className="p-3.5 rounded-lg bg-white border border-[#EAECF0] text-[12px] space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  RINGKASAN PERPINDAHAN
                </p>
                <p className="text-[#64748B]">
                  Dari: Shift {currentPair.shift.id_shift} ({currentPair.shift.hari}, {currentPair.shift.jam_mulai})
                </p>
                <p className="font-semibold text-[#0E4D53]">
                  Ke: {targetShiftId ? `Shift ${targetShiftId}` : 'Belum dipilih'}
                </p>
              </div>
            </div>

            <button
              type="submit"
              disabled={!isPeriodOpen}
              className={`w-full py-2.5 rounded-lg text-white text-[13px] font-semibold ${
                isPeriodOpen ? 'bg-[#0E4D53] hover:bg-[#09383C]' : 'bg-[#CBD5E1] cursor-not-allowed'
              }`}
            >
              Kirim Pengajuan Tukar Shift →
            </button>
          </div>
        </form>
      )}
    </AppShell>
  );
}
