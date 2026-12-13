import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Printer } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { FlaskMark } from '../../components/Logo';
import { useApp } from '../../context/AppContext';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';
const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat'];

export default function JadwalPdfPage() {

  const { currentUser } = useApp();

  const [scheduleData, setScheduleData] = useState({
    activePeriod: null,
    krs: null,
    shifts: []
  });

  useEffect(() => {
    let isMounted = true;

    const fetchSchedule = async () => {
      try {
        const token = localStorage.getItem('jadwalprak_token');

        if (!token) {
          throw new Error('Token autentikasi tidak ditemukan.');
        }

        const response = await fetch(
          `${API_BASE_URL}/pendaftaran-shift/me`,
          {
            method: 'GET',
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Gagal mengambil jadwal praktikum.'
          );
        }

        if (isMounted) {
          setScheduleData({
            activePeriod: result.data?.activePeriod || null,
            krs: result.data?.krs || null,
            shifts: result.data?.shifts || []
          });
        }
      } catch (error) {
        console.error('Fetch Jadwal Mahasiswa Error:', error);
      }
    };

    if (currentUser) {
      fetchSchedule();
    }

    return () => {
      isMounted = false;
    };
  }, [currentUser?.id_user]);

  const { activePeriod, krs, shifts } = scheduleData;

  const krsPraktikum = krs?.praktikum || [];
  const kuliah = krs?.jadwal_kuliah || [];

  const registeredShifts = krsPraktikum
    .map((kp) => {
      const reg = kp.pendaftaran;

      const shift = reg
        ? shifts.find(
          (s) => Number(s.id_shift) === Number(reg.id_shift)
        )
        : null;

      return { reg, shift };
    })
    .filter((item) => item.reg && item.shift);


  const handleDownloadPdf = async () => {
    try {
      const token = localStorage.getItem('jadwalprak_token');

      if (!token) {
        throw new Error('Token login tidak ditemukan.');
      }

      const response = await fetch(
        `${API_BASE_URL}/laporan/jadwal-praktikum/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
          result?.message || 'Gagal mengunduh PDF jadwal praktikum.'
        );
      }

      const blob = await response.blob();

      if (!blob.size || blob.type !== 'application/pdf') {
        throw new Error('File PDF tidak valid.');
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = `bukti_pendaftaran_${currentUser.nomor_induk}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {
      console.error('Download Jadwal PDF Error:', error);
      window.alert(error.message || 'Gagal mengunduh PDF.');
    }
  };

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · JADWAL & BUKTI PDF"
      title="Jadwal Praktikum Saya & Bukti Pendaftaran"
      subtitle="Lihat jadwal praktikum resmi Anda minggu ini dan cetak kartu bukti pendaftaran dalam format PDF."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Weekly Timetable */}
        <div className="no-print lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Kalender Mingguan Praktikum & Kuliah</h2>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
            {DAYS.map((day) => {
              const dayLabs = registeredShifts.filter((x) => x.shift.hari === day);
              const dayKuliah = kuliah.filter((k) => k.hari === day);
              return (
                <div key={day} className="p-3 rounded-lg bg-white border border-[#EAECF0] space-y-2 min-h-[260px]">
                  <p className="text-[12px] font-semibold text-[#0F172A]">{day}</p>
                  {dayLabs.map(({ shift }) => (
                    <div
                      key={shift.id_shift}
                      className="p-2.5 rounded-lg bg-[#0E4D53] text-white space-y-0.5"
                    >
                      <p className="text-[10px] font-semibold text-[#5EEAD4]">
                        {shift.jam_mulai}–{shift.jam_selesai}
                      </p>
                      <p className="text-[11px] font-semibold leading-snug">{shift.nama_mp}</p>
                      <p className="text-[10px] text-white/80">{shift.nama_ruang}</p>
                    </div>
                  ))}
                  {dayKuliah.map((k) => (
                    <div
                      key={k.id_jadwal}
                      className="p-2.5 rounded-lg bg-white border border-[#EAECF0] space-y-0.5"
                    >
                      <p className="text-[10px] font-medium text-[#64748B]">
                        {k.jam_mulai}–{k.jam_selesai}
                      </p>
                      <p className="text-[11px] font-medium text-[#0F172A] leading-snug">
                        {k.nama_mata_kuliah}
                      </p>
                      <p className="text-[10px] text-[#94A3B8]">Kuliah</p>
                    </div>
                  ))}
                  {dayLabs.length === 0 && dayKuliah.length === 0 && (
                    <p className="text-[11px] text-[#94A3B8]">Tidak ada jadwal</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Printable Official Proof Card (UC-16) */}
        <div className="lg:col-span-5 bg-white border border-[#CBD5E1] rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-[#EAECF0] pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#0E4D53] flex items-center justify-center">
                <FlaskMark size={26} variant="dark" />
              </div>
              <div>
                <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-[#0E4D53]">
                  KARTU BUKTI PENDAFTARAN
                </p>
                <p className="text-[14px] font-bold text-[#0F172A]">
                  Semester {activePeriod?.semester || '-'} {activePeriod?.tahun_ajaran || ''}
                </p>
              </div>
            </div>
            {krs && <StatusBadge status={krs.status} />}
          </div>

          <div className="p-3.5 rounded-lg bg-white border border-[#EAECF0] text-[13px] space-y-1">
            <p className="font-semibold text-[#0F172A]">{currentUser.nama}</p>
            <p className="text-[12px] text-[#64748B]">
              NIM <span className="font-mono">{currentUser.nomor_induk}</span> · {currentUser.email}
            </p>
          </div>

          <div className="space-y-2.5">
            {registeredShifts.length === 0 ? (
              <p className="text-[13px] text-[#64748B]">Belum ada shift praktikum yang terdaftar.</p>
            ) : (
              registeredShifts.map(({ reg, shift }) => (
                <div
                  key={reg.id_pendaftaran}
                  className="p-3.5 rounded-lg bg-white border border-[#EAECF0] border-[#0E4D53] space-y-0.5"
                >
                  <p className="text-[13px] font-semibold text-[#0E4D53]">
                    {shift.kode_mp} · {shift.nama_mp}
                  </p>
                  <p className="text-[12px] text-[#0F172A]">
                    Shift {shift.id_shift} — {shift.hari}, {shift.jam_mulai}–{shift.jam_selesai} WIB ·{' '}
                    {shift.nama_ruang}
                  </p>
                </div>
              ))
            )}
          </div>

          <div className="no-print space-y-2 pt-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak / Simpan Bukti Pendaftaran (PDF)</span>
            </button>
            <Link
              to="/mahasiswa/tukar"
              className="w-full inline-flex items-center justify-center py-2 rounded-lg bg-white border border-[#0E4D53] text-[#0E4D53] text-[12px] font-semibold hover:bg-slate-50"
            >
              Ingin pindah jadwal? Ajukan Tukar Shift
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
