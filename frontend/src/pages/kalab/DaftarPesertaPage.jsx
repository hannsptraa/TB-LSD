
import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

export default function DaftarPesertaPage() {
  const [shifts, setShifts] = useState([]);
  const [selectedShiftId, setSelectedShiftId] = useState('');
  const [participants, setParticipants] = useState([]);

  const selectedShift = shifts.find(
    (s) => Number(s.id_shift) === Number(selectedShiftId)
  );

  // Ambil daftar shift dari backend
  useEffect(() => {
    const controller = new AbortController();

    const fetchShifts = async () => {
      try {
        const token = localStorage.getItem('jadwalprak_token');

        if (!token) {
          throw new Error('Token login tidak ditemukan.');
        }

        const response = await fetch(
          `${API_BASE_URL}/laporan/pemerataan-shift`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.message || 'Gagal mengambil data shift.');
        }

        const rows = result.data.shifts || [];

        setShifts(rows);

        setSelectedShiftId((current) => {
          if (
            current &&
            rows.some((s) => Number(s.id_shift) === Number(current))
          ) {
            return current;
          }

          const defaultShift = rows[2] || rows[0];

          return defaultShift ? String(defaultShift.id_shift) : '';
        });

      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Fetch Shift Error:', error);
          window.alert(error.message || 'Gagal mengambil data shift.');
        }
      }
    };

    fetchShifts();

    return () => controller.abort();
  }, []);

  // Ambil peserta berdasarkan shift yang dipilih
  useEffect(() => {
    if (!selectedShiftId) {
      setParticipants([]);
      return;
    }

    const controller = new AbortController();

    const fetchParticipants = async () => {
      try {
        const token = localStorage.getItem('jadwalprak_token');

        if (!token) {
          throw new Error('Token login tidak ditemukan.');
        }

        const response = await fetch(
          `${API_BASE_URL}/laporan/shift/${selectedShiftId}/peserta`,
          {
            headers: {
              Authorization: `Bearer ${token}`
            },
            signal: controller.signal
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.message || 'Gagal mengambil daftar peserta.'
          );
        }

        setParticipants(result.data.participants || []);

      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Fetch Peserta Error:', error);
          setParticipants([]);
          window.alert(error.message || 'Gagal mengambil daftar peserta.');
        }
      }
    };

    setParticipants([]);
    fetchParticipants();

    return () => controller.abort();
  }, [selectedShiftId]);

  // Download PDF dari backend
  const handleDownloadPdf = async () => {
    try {
      if (!selectedShiftId) {
        throw new Error('Pilih shift terlebih dahulu.');
      }

      const token = localStorage.getItem('jadwalprak_token');

      if (!token) {
        throw new Error('Token login tidak ditemukan.');
      }

      const response = await fetch(
        `${API_BASE_URL}/laporan/shift/${selectedShiftId}/pdf`,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (!response.ok) {
        const result = await response.json().catch(() => null);

        throw new Error(
          result?.message || 'Gagal mengunduh PDF daftar peserta.'
        );
      }

      const blob = await response.blob();

      if (!blob.size || blob.type !== 'application/pdf') {
        throw new Error('File PDF tidak valid.');
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = `daftar_peserta_shift_${selectedShiftId}.pdf`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      setTimeout(() => URL.revokeObjectURL(url), 1000);

    } catch (error) {
      console.error('Download PDF Error:', error);
      window.alert(error.message || 'Gagal mengunduh PDF.');
    }
  };

  return (
    <AppShell
      eyebrow="PORTAL KEPALA LAB · EKSPOR PESERTA"
      title="Daftar Peserta Final per Shift"
      subtitle="Pilih jadwal shift untuk meninjau daftar praktikan resmi dan mengunduh lembar absensi final."
    >
      <div className="space-y-6">
        <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="flex-1 space-y-1.5">
            <label className="block text-[12px] font-medium text-[#0F172A]">
              Pilih Jadwal Shift Praktikum
            </label>

            <select
              value={selectedShiftId}
              onChange={(e) => setSelectedShiftId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53]"
            >
              {shifts.map((s) => (
                <option key={s.id_shift} value={s.id_shift}>
                  {s.kode_mp} · {s.nama_mp} — Shift {s.id_shift} ({s.hari}, {s.jam_mulai}–{s.jam_selesai} · {s.terisi}/{s.kuota})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Daftar Peserta (PDF)</span>
          </button>
        </div>

        <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EAECF0] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Peserta Terdaftar — {selectedShift?.nama_mp} Shift {selectedShift?.id_shift} ({participants.length} Mahasiswa)
            </h2>

            {selectedShift && (
              <StatusBadge status={selectedShift.status_shift} />
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="px-4 py-2.5">No</th>
                  <th className="px-4 py-2.5">NIM</th>
                  <th className="px-4 py-2.5">Nama Lengkap Praktikan</th>
                  <th className="px-4 py-2.5">Waktu Terdaftar</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                {participants.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-6 text-center text-[#64748B]"
                    >
                      Belum ada praktikan yang terdaftar pada shift ini.
                    </td>
                  </tr>
                ) : (
                  participants.map((p, idx) => (
                    <tr key={p.id_pendaftaran} className="bg-white">
                      <td className="px-4 py-3 text-[#64748B]">
                        {idx + 1}
                      </td>

                      <td className="px-4 py-3 font-mono text-[12px] font-semibold">
                        {p.nomor_induk}
                      </td>

                      <td className="px-4 py-3 font-medium text-[#0F172A]">
                        {p.nama}
                      </td>

                      <td className="px-4 py-3 text-[#64748B]">
                        {p.created_at}
                      </td>

                      <td className="px-4 py-3">
                        <StatusBadge status="terverifikasi" />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
