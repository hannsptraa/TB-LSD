
import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';

import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// ======================================================
// API HELPER
// ======================================================

async function apiRequest(path, options = {}) {
  const token = localStorage.getItem('jadwalprak_token');

  if (!token) {
    throw new Error('Sesi login tidak ditemukan. Silakan login kembali.');
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      ...options.headers
    }
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || 'Terjadi kesalahan pada server.');
  }

  return result;
}

// ======================================================
// VALIDASI BENTROK
// ======================================================

const isTimeOverlap = (startA, endA, startB, endB) => {
  return startA < endB && startB < endA;
};

// ======================================================
// HALAMAN PENGAJUAN TUKAR SHIFT
// ======================================================

export default function TukarShiftPage() {
  const [activePeriod, setActivePeriod] = useState(null);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const [krs, setKrs] = useState(null);
  const [registeredList, setRegisteredList] = useState([]);
  const [kuliah, setKuliah] = useState([]);
  const [shifts, setShifts] = useState([]);

  const [selectedRegId, setSelectedRegId] = useState(null);
  const [targetShiftId, setTargetShiftId] = useState(null);

  const [alasan, setAlasan] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // ==================================================
  // LOAD DATA DARI MYSQL
  // ==================================================

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    try {
      const result = await apiRequest('/tukar-shift/me');
      const data = result.data;

      const registrations = data.registeredList || [];

      setActivePeriod(data.activePeriod || null);
      setRegistrationOpen(Boolean(data.registrationOpen));

      setKrs(data.krs || null);
      setRegisteredList(registrations);
      setKuliah(data.kuliah || []);
      setShifts(data.shifts || []);

      setSelectedRegId((previous) => {
        const stillExists = registrations.some(
          (item) =>
            Number(item.reg.id_pendaftaran) === Number(previous)
        );

        return stillExists
          ? Number(previous)
          : registrations.length
            ? Number(registrations[0].reg.id_pendaftaran)
            : null;
      });

    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err.message
      });

    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // ==================================================
  // SHIFT ASAL YANG DIPILIH
  // ==================================================

  const currentPair = registeredList.find(
    (item) =>
      Number(item.reg.id_pendaftaran) === Number(selectedRegId)
  ) || registeredList[0];

  // ==================================================
  // SHIFT TERDAFTAR LAIN
  // ==================================================

  const otherRegisteredShifts = registeredList
    .filter(
      (item) =>
        Number(item.reg.id_pendaftaran) !==
        Number(currentPair?.reg.id_pendaftaran)
    )
    .map((item) => item.shift);

  // ==================================================
  // KANDIDAT SHIFT TUJUAN
  // ==================================================

  const candidateTargets = currentPair
    ? shifts
      .filter(
        (shift) =>
          Number(shift.id_mp) === Number(currentPair.shift.id_mp) &&
          Number(shift.id_shift) !== Number(currentPair.shift.id_shift)
      )
      .map((shift) => {
        const kuliahClash = kuliah.find(
          (item) =>
            item.hari === shift.hari &&
            isTimeOverlap(
              shift.jam_mulai,
              shift.jam_selesai,
              item.jam_mulai,
              item.jam_selesai
            )
        );

        const otherShiftClash = otherRegisteredShifts.find(
          (item) =>
            item.hari === shift.hari &&
            isTimeOverlap(
              shift.jam_mulai,
              shift.jam_selesai,
              item.jam_mulai,
              item.jam_selesai
            )
        );

        const clash = kuliahClash
          ? `${kuliahClash.nama_mata_kuliah} (${kuliahClash.jam_mulai}–${kuliahClash.jam_selesai})`
          : otherShiftClash
            ? `Shift ${otherShiftClash.nama_mp} (${otherShiftClash.jam_mulai}–${otherShiftClash.jam_selesai})`
            : null;

        return {
          ...shift,
          clash,
          eligible: !clash && Number(shift.sisa_kuota) > 0
        };
      })
    : [];

  // ==================================================
  // PILIH SHIFT TUJUAN DEFAULT
  // ==================================================

  useEffect(() => {
    const currentTargetIsEligible = candidateTargets.some(
      (item) =>
        item.eligible &&
        Number(item.id_shift) === Number(targetShiftId)
    );

    if (!currentTargetIsEligible) {
      setTargetShiftId(
        candidateTargets.find((item) => item.eligible)?.id_shift || null
      );
    }
  }, [selectedRegId, shifts, kuliah, registeredList]);

  // ==================================================
  // KIRIM PENGAJUAN
  // ==================================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setFeedback(null);

    if (!currentPair || !targetShiftId) {
      setFeedback({
        type: 'error',
        msg: 'Pilih shift tujuan yang tersedia dan bebas bentrok.'
      });
      return;
    }

    if (!alasan.trim()) {
      setFeedback({
        type: 'error',
        msg: 'Alasan akademik pertukaran shift wajib diisi.'
      });
      return;
    }

    if (currentPair.pendingRequest) {
      setFeedback({
        type: 'error',
        msg: 'Masih ada pengajuan yang menunggu keputusan koordinator.'
      });
      return;
    }

    setSaving(true);

    try {
      const result = await apiRequest('/tukar-shift/me', {
        method: 'POST',
        body: JSON.stringify({
          id_pendaftaran: currentPair.reg.id_pendaftaran,
          id_shift_tujuan: Number(targetShiftId),
          alasan: alasan.trim()
        })
      });

      setAlasan('');

      setFeedback({
        type: 'success',
        msg: result.message
      });

      await loadData(false);

    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err.message
      });

    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // LOADING
  // ==================================================

  if (loading) {
    return (
      <AppShell
        eyebrow="PORTAL PRAKTIKAN · TUKAR SHIFT"
        title="Ajukan Pertukaran Shift Praktikum"
        subtitle="Memuat data pendaftaran shift Anda."
      >
        <div className="p-5 rounded-2xl bg-white border border-[#EAECF0] text-[13px] text-[#64748B]">
          Memuat data pengajuan...
        </div>
      </AppShell>
    );
  }

  // ==================================================
  // KRS BELUM TERVERIFIKASI
  // ==================================================

  if (!krs || krs.status !== 'terverifikasi') {
    return (
      <AppShell
        eyebrow="PORTAL PRAKTIKAN · TUKAR SHIFT"
        title="Ajukan Pertukaran Shift Praktikum"
        subtitle="Mahasiswa harus memiliki KRS terverifikasi sebelum mengajukan pertukaran."
      >
        <div className="p-5 rounded-2xl bg-white border border-[#FCD34D] flex items-start gap-3 text-[13px]">
          <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0" />

          <div>
            <p className="font-semibold text-[#B45309]">
              Belum Bisa Mengajukan Tukar Shift
            </p>
            <p className="text-[#64748B] mt-1">
              {!krs
                ? 'Anda belum mempunyai KRS pada periode aktif.'
                : krs.status === 'ditolak'
                  ? `KRS ditolak: ${krs.catatan_verifikasi || '-'}`
                  : 'KRS Anda masih menunggu verifikasi koordinator.'}
            </p>
          </div>
        </div>
      </AppShell>
    );
  }

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · TUKAR SHIFT"
      title="Ajukan Pertukaran Shift Praktikum"
      subtitle="Shift asal Anda tetap aktif hingga Koordinator Asisten menyetujui pengajuan pertukaran."
    >
      <div className="space-y-5">

        {/* PERIODE */}

        {activePeriod && (
          <p className="text-[12px] text-[#64748B]">
            Semester {activePeriod.semester} {activePeriod.tahun_ajaran}
          </p>
        )}

        {/* STATUS PENDAFTARAN */}

        {!registrationOpen && (
          <div className="p-4 rounded-2xl bg-white border border-[#FCA5A5] flex items-center gap-3 text-[13px] text-[#B91C1C]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>
              Masa pendaftaran sedang ditutup. Pengajuan tukar shift tidak dapat dikirim saat ini.
            </span>
          </div>
        )}

        {/* FEEDBACK */}

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-[13px] ${feedback.type === 'error'
                ? 'bg-white border-[#FCA5A5] text-[#B91C1C]'
                : 'bg-white border-[#6EE7B7] text-[#047857]'
              }`}
          >
            {feedback.msg}
          </div>
        )}

        {/* BELUM ADA PENDAFTARAN */}

        {registeredList.length === 0 ? (
          <div className="p-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] text-[13px] text-[#64748B]">
            Anda belum memiliki shift praktikum terdaftar untuk ditukar.
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-12 gap-6"
          >

            {/* SHIFT ASAL DAN TUJUAN */}

            <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-5">

              <div className="space-y-2">
                <label className="block text-[14px] font-semibold text-[#0F172A]">
                  1. Shift Terdaftar yang Ingin Ditukar
                </label>

                <div className="space-y-2">
                  {registeredList.map(({ reg, shift }) => {
                    const isActive =
                      Number(reg.id_pendaftaran) ===
                      Number(currentPair?.reg.id_pendaftaran);

                    const hasPending = Boolean(
                      registeredList.find(
                        (item) =>
                          Number(item.reg.id_pendaftaran) ===
                          Number(reg.id_pendaftaran)
                      )?.pendingRequest
                    );

                    return (
                      <button
                        key={reg.id_pendaftaran}
                        type="button"
                        onClick={() => {
                          setSelectedRegId(Number(reg.id_pendaftaran));
                          setTargetShiftId(null);
                          setFeedback(null);
                        }}
                        className={`w-full p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 ${isActive
                            ? 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]'
                            : 'bg-white border-[#EAECF0]'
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

                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <StatusBadge status="terverifikasi" />

                          {hasPending && (
                            <span className="text-[10px] text-[#B45309]">
                              Ada pengajuan menunggu
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[14px] font-semibold text-[#0F172A]">
                  2. Pilih Shift Tujuan
                </label>

                {currentPair?.pendingRequest && (
                  <div className="p-3 rounded-lg bg-white border border-[#FCD34D] text-[12px] text-[#92400E]">
                    Pengajuan #{currentPair.pendingRequest.id_pengajuan} sedang menunggu keputusan koordinator. Anda belum dapat mengirim pengajuan lain untuk praktikum ini.
                  </div>
                )}

                <div className="space-y-2">
                  {candidateTargets.map((target) => {
                    const isSelected =
                      Number(target.id_shift) === Number(targetShiftId);

                    return (
                      <button
                        key={target.id_shift}
                        type="button"
                        disabled={
                          !target.eligible ||
                          Boolean(currentPair?.pendingRequest)
                        }
                        onClick={() =>
                          setTargetShiftId(Number(target.id_shift))
                        }
                        className={`w-full p-3.5 rounded-lg border text-left flex items-center justify-between gap-3 transition ${!target.eligible
                            ? 'bg-white border-[#EAECF0] opacity-60 cursor-not-allowed'
                            : isSelected
                              ? 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]'
                              : 'bg-white border-[#EAECF0] hover:bg-slate-50'
                          }`}
                      >
                        <div>
                          <p className="text-[13px] font-semibold text-[#0F172A]">
                            Shift {target.id_shift} — {target.hari}, {target.jam_mulai}–{target.jam_selesai} WIB · {target.nama_ruang}
                          </p>

                          <p className={`text-[12px] ${target.clash
                              ? 'text-[#B91C1C]'
                              : 'text-[#64748B]'
                            }`}>
                            {target.clash
                              ? `Bentrok dengan ${target.clash}`
                              : Number(target.sisa_kuota) === 0
                                ? 'Kuota penuh'
                                : `Sisa ${target.sisa_kuota} dari ${target.kuota} kursi · Bebas bentrok`}
                          </p>
                        </div>

                        <StatusBadge
                          status={
                            target.clash
                              ? 'bentrok'
                              : Number(target.sisa_kuota) === 0
                                ? 'Penuh'
                                : 'Tersedia'
                          }
                        />
                      </button>
                    );
                  })}

                  {candidateTargets.length === 0 && (
                    <p className="p-4 text-[12px] text-[#64748B] border border-[#EAECF0] rounded-lg">
                      Belum tersedia shift tujuan untuk mata praktikum ini.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* ALASAN DAN RINGKASAN */}

            <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4 flex flex-col justify-between">

              <div className="space-y-4">

                <div>
                  <h2 className="text-[15px] font-semibold text-[#0F172A]">
                    3. Alasan Pertukaran Shift
                  </h2>

                  <p className="text-[12px] text-[#64748B] mt-0.5">
                    Sertakan alasan akademik atau perubahan jadwal resmi agar dapat ditinjau Koordinator.
                  </p>
                </div>

                <textarea
                  rows={4}
                  maxLength={255}
                  value={alasan}
                  onChange={(e) => setAlasan(e.target.value)}
                  placeholder="Contoh: Ada jadwal kuliah pengganti tambahan pada Rabu pagi..."
                  disabled={!registrationOpen || Boolean(currentPair?.pendingRequest)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                />

                <p className="text-right text-[11px] text-[#94A3B8]">
                  {alasan.length}/255 karakter
                </p>

                <div className="p-3.5 rounded-lg bg-white border border-[#EAECF0] text-[12px] space-y-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    RINGKASAN PERPINDAHAN
                  </p>

                  <p className="text-[#64748B]">
                    Dari: {currentPair
                      ? `Shift ${currentPair.shift.id_shift} (${currentPair.shift.hari}, ${currentPair.shift.jam_mulai})`
                      : '-'}
                  </p>

                  <p className="font-semibold text-[#0E4D53]">
                    Ke: {targetShiftId
                      ? `Shift ${targetShiftId}`
                      : 'Belum dipilih'}
                  </p>
                </div>

              </div>

              <button
                type="submit"
                disabled={
                  !registrationOpen ||
                  saving ||
                  !targetShiftId ||
                  Boolean(currentPair?.pendingRequest)
                }
                className={`w-full py-2.5 rounded-lg text-white text-[13px] font-semibold ${registrationOpen && !saving && targetShiftId &&
                    !currentPair?.pendingRequest
                    ? 'bg-[#0E4D53] hover:bg-[#09383C]'
                    : 'bg-[#CBD5E1] cursor-not-allowed'
                  }`}
              >
                {saving
                  ? 'Mengirim Pengajuan...'
                  : 'Kirim Pengajuan Tukar Shift →'}
              </button>

            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}
