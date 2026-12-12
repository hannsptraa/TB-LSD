
import React, {
  useState,
  useEffect,
  useCallback
} from 'react';

import { AlertCircle, CheckCircle2 } from 'lucide-react';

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
// VALIDASI BENTROK WAKTU
// ======================================================

const isTimeOverlap = (startA, endA, startB, endB) => {
  return startA < endB && startB < endA;
};

// ======================================================
// HALAMAN PILIH SHIFT
// ======================================================

export default function PilihShiftPage() {
  const [activePeriod, setActivePeriod] = useState(null);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const [krs, setKrs] = useState(null);
  const [courses, setCourses] = useState([]);
  const [kuliah, setKuliah] = useState([]);
  const [shifts, setShifts] = useState([]);

  const [activeMpId, setActiveMpId] = useState(null);
  const [confirmTarget, setConfirmTarget] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState(null);

  // ==================================================
  // LOAD DATA DARI MYSQL
  // ==================================================

  const loadData = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    try {
      const result = await apiRequest('/pendaftaran-shift/me');
      const data = result.data;

      const praktikumRows = data.krs?.praktikum || [];

      setActivePeriod(data.activePeriod || null);
      setRegistrationOpen(Boolean(data.registrationOpen));

      setKrs(data.krs || null);
      setCourses(praktikumRows);
      setKuliah(data.krs?.jadwal_kuliah || []);
      setShifts(data.shifts || []);

      // Pertahankan tab yang sedang aktif jika masih tersedia.
      setActiveMpId((previous) => {
        const stillAvailable = praktikumRows.some(
          (item) => Number(item.id_mp) === Number(previous)
        );

        if (stillAvailable) {
          return Number(previous);
        }

        return praktikumRows.length
          ? Number(praktikumRows[0].id_mp)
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
  // STATUS KRS
  // ==================================================

  const isVerified = krs?.status === 'terverifikasi';

  const activeCourse = courses.find(
    (item) => Number(item.id_mp) === Number(activeMpId)
  );

  const existingReg = activeCourse?.pendaftaran || null;

  // ==================================================
  // SHIFT LAIN YANG SUDAH DIPILIH
  // ==================================================

  const otherRegisteredShifts = courses
    .filter((course) => (
      Number(course.id_mp) !== Number(activeMpId) &&
      course.pendaftaran
    ))
    .map((course) => {
      return shifts.find(
        (shift) =>
          Number(shift.id_shift) ===
          Number(course.pendaftaran.id_shift)
      );
    })
    .filter(Boolean);

  // ==================================================
  // REKOMENDASI SHIFT
  // ==================================================

  const shiftsForCourse = shifts
    .filter(
      (shift) =>
        Number(shift.id_mp) === Number(activeMpId)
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

      const shiftClash = otherRegisteredShifts.find(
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
        ? {
          label: `kuliah ${kuliahClash.nama_mata_kuliah} (${kuliahClash.jam_mulai}–${kuliahClash.jam_selesai})`
        }
        : shiftClash
          ? {
            label: `shift ${shiftClash.nama_mp} (${shiftClash.jam_mulai}–${shiftClash.jam_selesai})`
          }
          : null;

      const isRecommended =
        !clash && Number(shift.sisa_kuota) > 0;

      return {
        ...shift,
        clash,
        isRecommended
      };
    });

  // ==================================================
  // KONFIRMASI PENDAFTARAN
  // ==================================================

  const handleConfirmRegister = async () => {
    if (!activeCourse || !confirmTarget || saving) {
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const result = await apiRequest('/pendaftaran-shift/me', {
        method: 'POST',
        body: JSON.stringify({
          id_krs_praktikum: activeCourse.id_krs_praktikum,
          id_shift: confirmTarget.id_shift
        })
      });

      setConfirmTarget(null);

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
        eyebrow="PORTAL PRAKTIKAN · PEMILIHAN SHIFT"
        title="Pemilihan Shift Praktikum"
        subtitle="Memuat rekomendasi shift berdasarkan KRS Anda."
      >
        <div className="p-5 rounded-2xl bg-white border border-[#EAECF0] text-[13px] text-[#64748B]">
          Memuat data rekomendasi shift...
        </div>
      </AppShell>
    );
  }

  // ==================================================
  // KRS BELUM TERVERIFIKASI
  // ==================================================

  if (!krs || !isVerified) {
    const message = !krs
      ? 'Anda belum memiliki KRS pada periode aktif.'
      : krs.status === 'ditolak'
        ? `KRS Anda ditolak. Catatan koordinator: ${krs.catatan_verifikasi || '-'}`
        : 'KRS Anda masih menunggu verifikasi Koordinator Asisten.';

    return (
      <AppShell
        eyebrow="PORTAL PRAKTIKAN · PEMILIHAN SHIFT"
        title="Pemilihan Shift Praktikum"
        subtitle="KRS harus terverifikasi sebelum mahasiswa dapat memilih shift."
        headerRight={
          krs ? <StatusBadge status={krs.status} /> : null
        }
      >
        <div className="p-5 rounded-2xl bg-white border border-[#FCD34D] flex items-start gap-3 text-[13px] text-[#0F172A] shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          <AlertCircle className="w-5 h-5 text-[#F59E0B] shrink-0" />

          <div>
            <p className="font-semibold">Belum Bisa Memilih Shift</p>
            <p className="mt-1">{message}</p>
          </div>
        </div>
      </AppShell>
    );
  }

  // ==================================================
  // RENDER HALAMAN PILIH SHIFT
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · PEMILIHAN SHIFT"
      title="Pemilihan Shift Praktikum"
      subtitle="Pilih satu jadwal shift yang bebas bentrok untuk setiap mata praktikum pada KRS Anda."
      headerRight={<StatusBadge status="terverifikasi" />}
    >
      <div className="space-y-5">

        {/* PERIODE */}

        {activePeriod && (
          <div className="text-[12px] text-[#64748B]">
            Semester {activePeriod.semester} {activePeriod.tahun_ajaran}
          </div>
        )}

        {/* STATUS PENDAFTARAN */}

        {!registrationOpen && (
          <div className="p-4 rounded-2xl bg-white border border-[#FCD34D] flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0" />

            <div>
              <p className="text-[13px] font-semibold text-[#B45309]">
                Pendaftaran Shift Sedang Ditutup
              </p>
              <p className="text-[12px] text-[#64748B] mt-1">
                Anda masih dapat melihat jadwal dan pilihan yang sudah terdaftar.
              </p>
            </div>
          </div>
        )}

        {/* FEEDBACK */}

        {feedback && (
          <div
            className={`p-3.5 rounded-2xl border text-[13px] flex items-start gap-2 ${feedback.type === 'error'
                ? 'bg-white border-[#FCA5A5] text-[#B91C1C]'
                : 'bg-white border-[#6EE7B7] text-[#047857]'
              }`}
          >
            {feedback.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}

            {feedback.msg}
          </div>
        )}

        {/* COURSE TABS */}

        <div className="border-b border-[#EAECF0] flex flex-wrap gap-6">
          {courses.map((course) => {
            const isActive =
              Number(course.id_mp) === Number(activeMpId);

            return (
              <button
                key={course.id_krs_praktikum}
                type="button"
                onClick={() => {
                  setActiveMpId(Number(course.id_mp));
                  setConfirmTarget(null);
                  setFeedback(null);
                }}
                className={`pb-3 text-[13px] border-b-2 transition-colors flex items-center gap-2 ${isActive
                    ? 'border-[#0E4D53] text-[#0E4D53] font-semibold'
                    : 'border-transparent text-[#64748B] hover:text-[#0F172A] font-medium'
                  }`}
              >
                <span>{course.nama_mp}</span>

                <span className="text-[11px] font-normal text-[#94A3B8]">
                  {course.pendaftaran
                    ? '· Terdaftar'
                    : '· Belum dipilih'}
                </span>
              </button>
            );
          })}
        </div>

        {/* TABEL SHIFT */}

        <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">

          <div className="px-6 py-4 border-b border-[#EAECF0] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                Daftar Jadwal Shift
              </h2>

              <p className="text-[12px] text-[#64748B] mt-0.5">
                {existingReg
                  ? `Anda sudah terdaftar pada Shift ${existingReg.id_shift} untuk mata praktikum ini.`
                  : 'Shift berlabel Rekomendasi aman dari seluruh jadwal kuliah dan praktikum Anda.'}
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

                {shiftsForCourse.map((shift) => {
                  const isSelectedShift =
                    Number(existingReg?.id_shift) ===
                    Number(shift.id_shift);

                  const canPick =
                    registrationOpen &&
                    !existingReg &&
                    Number(shift.sisa_kuota) > 0 &&
                    !shift.clash;

                  return (
                    <tr
                      key={shift.id_shift}
                      className="bg-white hover:bg-[#F8FAFB] transition-colors"
                    >

                      <td className="px-6 py-3.5 font-semibold text-[#0F172A]">
                        Shift {shift.id_shift}
                      </td>

                      <td className="px-4 py-3.5 text-[#334155]">
                        {shift.hari}, {shift.jam_mulai} – {shift.jam_selesai} WIB
                      </td>

                      <td className="px-4 py-3.5 text-[#64748B]">
                        {shift.nama_ruang}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-[12px] text-[#334155]">
                        {shift.terisi}/{shift.kuota}
                      </td>

                      <td className="px-4 py-3.5 text-[12px] text-[#64748B]">
                        {shift.clash
                          ? `Bentrok ${shift.clash.label}`
                          : Number(shift.sisa_kuota) === 0
                            ? 'Kuota penuh'
                            : 'Bebas bentrok'}
                      </td>

                      <td className="px-4 py-3.5">
                        <StatusBadge
                          status={
                            Number(shift.sisa_kuota) === 0
                              ? 'Penuh'
                              : shift.clash
                                ? 'bentrok'
                                : 'rekomendasi'
                          }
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
                            onClick={() => setConfirmTarget(shift)}
                            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold transition-colors ${canPick
                                ? 'bg-[#0E4D53] hover:bg-[#09383C] text-white'
                                : 'bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed'
                              }`}
                          >
                            {!registrationOpen
                              ? 'Ditutup'
                              : shift.clash
                                ? 'Bentrok'
                                : Number(shift.sisa_kuota) === 0
                                  ? 'Penuh'
                                  : existingReg
                                    ? 'Tidak tersedia'
                                    : 'Pilih'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {shiftsForCourse.length === 0 && (
                  <tr>
                    <td
                      colSpan="7"
                      className="px-6 py-8 text-center text-[12px] text-[#94A3B8]"
                    >
                      Belum ada jadwal shift untuk mata praktikum ini.
                    </td>
                  </tr>
                )}

              </tbody>
            </table>
          </div>
        </div>

        {courses.length === 0 && (
          <div className="p-5 rounded-2xl bg-white border border-[#EAECF0] text-[13px] text-[#64748B]">
            KRS Anda sudah terverifikasi, tetapi belum memiliki mata praktikum.
          </div>
        )}

      </div>

      {/* MODAL KONFIRMASI */}

      {confirmTarget && (
        <div className="fixed inset-0 z-50 bg-[#0F172A]/60 flex items-center justify-center p-4">

          <div className="bg-white border border-[#EAECF0] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-lg">

            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-bold text-[#0F172A]">
                Konfirmasi Pendaftaran Shift
              </h3>

              <StatusBadge
                status={
                  confirmTarget.isRecommended
                    ? 'rekomendasi'
                    : 'Tersedia'
                }
              />
            </div>

            <div className="divide-y divide-[#F1F5F9] border-y border-[#EAECF0] text-[13px]">

              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#64748B]">Mata Praktikum</span>
                <span className="font-semibold text-[#0F172A] text-right">
                  {confirmTarget.nama_mp}
                </span>
              </div>

              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#64748B]">Jadwal Shift</span>
                <span className="font-semibold text-[#0E4D53] text-right">
                  Shift {confirmTarget.id_shift} · {confirmTarget.hari}, {confirmTarget.jam_mulai}–{confirmTarget.jam_selesai}
                </span>
              </div>

              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#64748B]">Ruang Lab</span>
                <span className="font-semibold text-[#0F172A]">
                  {confirmTarget.nama_ruang}
                </span>
              </div>

              <div className="py-2.5 flex justify-between gap-3">
                <span className="text-[#64748B]">Sisa Kuota</span>
                <span className="font-semibold text-[#0F172A]">
                  {confirmTarget.sisa_kuota} dari {confirmTarget.kuota} kursi
                </span>
              </div>

            </div>

            <p className="text-[12px] text-[#64748B]">
              Setiap mahasiswa hanya dapat memilih satu shift per mata praktikum.
              Sistem akan memeriksa ulang bentrok jadwal dan kuota sebelum menyimpan.
            </p>

            <div className="flex items-center justify-end gap-2.5">

              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-lg border border-[#CBD5E1] text-[13px] font-medium text-[#334155] hover:bg-slate-50 disabled:opacity-50"
              >
                Batal
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmRegister}
                className="px-4 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold disabled:opacity-50"
              >
                {saving ? 'Menyimpan...' : 'Konfirmasi Daftar Shift'}
              </button>

            </div>

          </div>
        </div>
      )}

    </AppShell>
  );
}
