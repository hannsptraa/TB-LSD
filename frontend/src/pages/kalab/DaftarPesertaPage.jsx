import React, { useState } from 'react';
import { Download } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function DaftarPesertaPage() {
  const { db, shiftsWithQuota } = useApp();
  const [selectedShiftId, setSelectedShiftId] = useState(shiftsWithQuota[2]?.id_shift || shiftsWithQuota[0]?.id_shift);

  const selectedShift = shiftsWithQuota.find((s) => s.id_shift === Number(selectedShiftId));
  const participants = db.pendaftaran_shift
    .filter((p) => p.id_shift === Number(selectedShiftId))
    .map((p) => {
      const kmp = db.krs_praktikum.find((x) => x.id_krs_praktikum === p.id_krs_praktikum);
      const krs = db.krs_semester.find((x) => x.id_krs === kmp?.id_krs);
      const user = db.users.find((u) => u.id_user === krs?.id_user);
      return { id_pendaftaran: p.id_pendaftaran, created_at: p.created_at, user };
    })
    .filter((x) => x.user);

  const handleDownloadCsv = () => {
    const header = 'No,NIM,Nama Praktikan,Email,Waktu Terdaftar\n';
    const rows = participants
      .map((p, idx) => `${idx + 1},"${p.user.nomor_induk}","${p.user.nama}","${p.user.email}","${p.created_at}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `peserta_shift_${selectedShift?.kode_mp || 'lab'}_${selectedShiftId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
              onChange={(e) => setSelectedShiftId(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53]"
            >
              {shiftsWithQuota.map((s) => (
                <option key={s.id_shift} value={s.id_shift}>
                  {s.kode_mp} · {s.nama_mp} — Shift {s.id_shift} ({s.hari}, {s.jam_mulai}–{s.jam_selesai} · {s.terisi}/{s.kuota})
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Unduh Daftar Peserta (CSV)</span>
          </button>
        </div>

        <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#EAECF0] flex items-center justify-between">
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Peserta Terdaftar — {selectedShift?.nama_mp} Shift {selectedShift?.id_shift} ({participants.length} Mahasiswa)
            </h2>
            {selectedShift && <StatusBadge status={selectedShift.status_shift} />}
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
                    <td colSpan={5} className="px-4 py-6 text-center text-[#64748B]">
                      Belum ada praktikan yang terdaftar pada shift ini.
                    </td>
                  </tr>
                ) : (
                  participants.map((p, idx) => (
                    <tr key={p.id_pendaftaran} className="bg-white">
                      <td className="px-4 py-3 text-[#64748B]">{idx + 1}</td>
                      <td className="px-4 py-3 font-mono text-[12px] font-semibold">{p.user.nomor_induk}</td>
                      <td className="px-4 py-3 font-medium text-[#0F172A]">{p.user.nama}</td>
                      <td className="px-4 py-3 text-[#64748B]">{p.created_at}</td>
                      <td className="px-4 py-3"><StatusBadge status="terverifikasi" /></td>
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
