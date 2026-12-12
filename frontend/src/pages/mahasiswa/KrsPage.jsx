import React, { useState } from 'react';
import { Plus, Trash2, AlertCircle, Check } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export default function KrsPage() {
  const { currentUser, db, activePeriod, submitKrs } = useApp();

  const krs = db.krs_semester.find(
    (k) => k.id_user === currentUser.id_user && k.id_periode === activePeriod.id_periode
  );
  const existingMpIds = krs
    ? db.krs_praktikum.filter((x) => x.id_krs === krs.id_krs).map((x) => x.id_mp)
    : [];
  const existingKuliah = krs
    ? db.jadwal_kuliah_krs.filter((x) => x.id_krs === krs.id_krs)
    : [];

  const [selectedMp, setSelectedMp] = useState(existingMpIds.length ? existingMpIds : [1, 2]);
  const [kuliahRows, setKuliahRows] = useState(
    existingKuliah.length
      ? existingKuliah
      : [{ id_jadwal: 1, nama_mata_kuliah: 'Sistem Operasi', hari: 'Senin', jam_mulai: '08:00', jam_selesai: '09:40' }]
  );

  const [newMk, setNewMk] = useState('');
  const [newHari, setNewHari] = useState('Selasa');
  const [newMulai, setNewMulai] = useState('09:00');
  const [newSelesai, setNewSelesai] = useState('10:40');
  const [feedback, setFeedback] = useState(null);

  const toggleMp = (id_mp) => {
    setSelectedMp((prev) =>
      prev.includes(id_mp) ? prev.filter((x) => x !== id_mp) : [...prev, id_mp]
    );
  };

  const handleAddRow = () => {
    if (!newMk.trim()) return;
    setKuliahRows((prev) => [
      ...prev,
      {
        id_jadwal: Date.now(),
        nama_mata_kuliah: newMk.trim(),
        hari: newHari,
        jam_mulai: newMulai,
        jam_selesai: newSelesai
      }
    ]);
    setNewMk('');
  };

  const handleRemoveRow = (id) => {
    setKuliahRows((prev) => prev.filter((r) => r.id_jadwal !== id));
  };

  const handleSave = () => {
    const res = submitKrs(currentUser.id_user, selectedMp, kuliahRows);
    if (!res.ok) {
      setFeedback({ type: 'error', msg: res.error });
    } else {
      setFeedback({
        type: 'success',
        msg: 'Data KRS berhasil dikirim dan berstatus Menunggu Verifikasi Koordinator Asisten.'
      });
    }
  };

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · PENGISIAN KRS"
      title={`Data KRS Semester ${activePeriod.semester} ${activePeriod.tahun_ajaran}`}
      subtitle="Masukkan mata praktikum dan jadwal kuliah reguler Anda secara manual tanpa unggah berkas."
      headerRight={krs ? <StatusBadge status={krs.status} /> : null}
    >
      <div className="space-y-6">
        {/* Rejection Revision Alert (HF-03) */}
        {krs?.status === 'ditolak' && (
          <div className="p-4 rounded-2xl bg-white border border-[#EAECF0] border-[#FCA5A5] flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
            <div>
              <p className="text-[13px] font-semibold text-[#B91C1C]">
                KRS Ditolak — Perlu Perbaikan Sebelum Memilih Shift
              </p>
              <p className="text-[13px] text-[#0F172A] mt-0.5">
                Catatan Koordinator: “{krs.catatan_verifikasi}”
              </p>
            </div>
          </div>
        )}

        {krs?.status === 'menunggu_verifikasi' && (
          <div className="p-4 rounded-2xl bg-white border border-[#EAECF0] border-[#FCD34D] flex items-center justify-between gap-4">
            <p className="text-[13px] text-[#0F172A]">
              <span className="font-semibold text-[#B45309]">Menunggu Verifikasi:</span> Pemilihan
              shift praktikum akan terbuka otomatis setelah Koordinator Asisten menyetujui KRS Anda.
            </p>
            <StatusBadge status="menunggu_verifikasi" />
          </div>
        )}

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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Mata Praktikum Checklist */}
          <div className="lg:col-span-4 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#0F172A]">1. Mata Praktikum Diambil</h2>
              <p className="text-[12px] text-[#64748B] mt-0.5">
                Centang praktikum yang tercantum pada KRS Anda semester ini.
              </p>
            </div>

            <div className="divide-y divide-[#E2E8F0] border border-[#EAECF0] rounded-lg overflow-hidden">
              {db.mata_praktikum.map((mp) => {
                const checked = selectedMp.includes(mp.id_mp);
                return (
                  <button
                    key={mp.id_mp}
                    type="button"
                    onClick={() => toggleMp(mp.id_mp)}
                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors ${
                      checked ? 'bg-white border-[#0E4D53]' : 'bg-white hover:bg-slate-50'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${
                        checked
                          ? 'bg-[#0E4D53] border-[#0E4D53] text-white'
                          : 'bg-white border-[#CBD5E1]'
                      }`}
                    >
                      {checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#0F172A]">
                        {mp.kode_mp} · {mp.nama_mp}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Jadwal Kuliah Reguler */}
          <div className="lg:col-span-8 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4 flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#0F172A]">
                  2. Jadwal Kuliah Reguler Mingguan
                </h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Digunakan sistem untuk menyaring rekomendasi shift praktikum agar tidak bentrok.
                </p>
              </div>

              {/* Add row form */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-xl bg-white border border-[#EAECF0] items-end">
                <div className="sm:col-span-8">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">Mata Kuliah</label>
                  <input
                    type="text"
                    value={newMk}
                    onChange={(e) => setNewMk(e.target.value)}
                    placeholder="mis. Etika Profesi TI"
                    className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">Hari</label>
                  <select
                    value={newHari}
                    onChange={(e) => setNewHari(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53]"
                  >
                    {DAYS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">Jam Mulai</label>
                  <input
                    type="time"
                    value={newMulai}
                    onChange={(e) => setNewMulai(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label className="block text-[11px] font-medium text-[#64748B] mb-1">Jam Selesai</label>
                  <input
                    type="time"
                    value={newSelesai}
                    onChange={(e) => setNewSelesai(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53]"
                  />
                </div>
                <div className="sm:col-span-4">
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tambah Jadwal</span>
                  </button>
                </div>
              </div>

              {/* Table */}
              <div className="border border-[#EAECF0] rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="px-4 py-2.5">Mata Kuliah</th>
                      <th className="px-4 py-2.5">Hari</th>
                      <th className="px-4 py-2.5">Jam Kuliah</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
                    {kuliahRows.map((r) => (
                      <tr key={r.id_jadwal} className="bg-white">
                        <td className="px-4 py-3 font-medium text-[#0F172A]">{r.nama_mata_kuliah}</td>
                        <td className="px-4 py-3 text-[#64748B]">{r.hari}</td>
                        <td className="px-4 py-3 font-mono text-[12px] text-[#0F172A]">
                          {r.jam_mulai} – {r.jam_selesai}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveRow(r.id_jadwal)}
                            className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-4 border-t border-[#EAECF0] flex items-center justify-between gap-4">
              <p className="text-[12px] text-[#64748B]">
                Pastikan seluruh jadwal kuliah sudah benar sebelum dikirim.
              </p>
              <button
                type="button"
                onClick={handleSave}
                className="px-5 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold transition-colors"
              >
                {krs?.status === 'ditolak' ? 'Kirim Ulang KRS untuk Verifikasi' : 'Simpan & Kirim KRS'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
