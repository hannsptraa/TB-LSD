import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Trash2, AlertCircle, Check } from 'lucide-react';

import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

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
// HALAMAN KRS MAHASISWA
// ======================================================

export default function KrsPage() {
  const [activePeriod, setActivePeriod] = useState(null);
  const [registrationOpen, setRegistrationOpen] = useState(false);

  const [krs, setKrs] = useState(null);
  const [mataPraktikum, setMataPraktikum] = useState([]);

  const [selectedMp, setSelectedMp] = useState([]);
  const [kuliahRows, setKuliahRows] = useState([]);

  const [newMk, setNewMk] = useState('');
  const [newHari, setNewHari] = useState('Selasa');
  const [newMulai, setNewMulai] = useState('09:00');
  const [newSelesai, setNewSelesai] = useState('10:40');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [feedback, setFeedback] = useState(null);

  // ==================================================
  // LOAD DATA KRS DARI MYSQL
  // ==================================================

  const loadKrs = useCallback(async () => {
    setLoading(true);

    try {
      const result = await apiRequest('/krs/me');
      const data = result.data;

      setActivePeriod(data.activePeriod || null);
      setRegistrationOpen(Boolean(data.registrationOpen));

      setMataPraktikum(data.mata_praktikum || []);
      setKrs(data.krs || null);

      setSelectedMp(
        data.krs?.selected_mp_ids || []
      );

      setKuliahRows(
        data.krs?.jadwal_kuliah || []
      );

      setFeedback(null);

    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err.message
      });

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKrs();
  }, [loadKrs]);

  // ==================================================
  // STATUS EDIT KRS
  // ==================================================

  const isVerified = krs?.status === 'terverifikasi';

  const canEdit = registrationOpen && !isVerified;

  // ==================================================
  // PILIH MATA PRAKTIKUM
  // ==================================================

  const toggleMp = (id_mp) => {
    if (!canEdit) return;

    setSelectedMp((prev) =>
      prev.includes(id_mp)
        ? prev.filter((id) => id !== id_mp)
        : [...prev, id_mp]
    );
  };

  // ==================================================
  // TAMBAH JADWAL KULIAH
  // ==================================================

  const handleAddRow = () => {
    if (!canEdit) return;

    if (!newMk.trim()) {
      setFeedback({
        type: 'error',
        msg: 'Nama mata kuliah wajib diisi.'
      });
      return;
    }

    if (!newMulai || !newSelesai || newSelesai <= newMulai) {
      setFeedback({
        type: 'error',
        msg: 'Jam selesai harus lebih besar dari jam mulai.'
      });
      return;
    }

    const hasConflict = kuliahRows.some((row) =>
      row.hari === newHari &&
      newMulai < row.jam_selesai &&
      row.jam_mulai < newSelesai
    );

    if (hasConflict) {
      setFeedback({
        type: 'error',
        msg: `Jadwal kuliah bentrok pada hari ${newHari}.`
      });
      return;
    }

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
    setFeedback(null);
  };

  // ==================================================
  // HAPUS JADWAL KULIAH
  // ==================================================

  const handleRemoveRow = (id) => {
    if (!canEdit) return;

    setKuliahRows((prev) =>
      prev.filter((row) => row.id_jadwal !== id)
    );
  };

  // ==================================================
  // SIMPAN / KIRIM KRS
  // ==================================================

  const handleSave = async () => {
    if (!canEdit) {
      setFeedback({
        type: 'error',
        msg: isVerified
          ? 'KRS sudah terverifikasi dan tidak dapat diubah.'
          : 'Pendaftaran KRS sedang tidak dibuka.'
      });
      return;
    }

    setSaving(true);
    setFeedback(null);

    try {
      const result = await apiRequest('/krs/me', {
        method: 'PUT',
        body: JSON.stringify({
          selected_mp: selectedMp,
          jadwal_kuliah: kuliahRows.map((row) => ({
            nama_mata_kuliah: row.nama_mata_kuliah,
            hari: row.hari,
            jam_mulai: row.jam_mulai,
            jam_selesai: row.jam_selesai
          }))
        })
      });

      await loadKrs();

      setFeedback({
        type: 'success',
        msg: result.message
      });

      await loadKrs();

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
  // RENDER
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · PENGISIAN KRS"
      title={
        activePeriod
          ? `Data KRS Semester ${activePeriod.semester} ${activePeriod.tahun_ajaran}`
          : 'Data KRS Mahasiswa'
      }
      subtitle="Masukkan mata praktikum dan jadwal kuliah reguler Anda secara manual tanpa unggah berkas."
      headerRight={krs ? <StatusBadge status={krs.status} /> : null}
    >
      <div className="space-y-6">

        {/* LOADING */}

        {loading && (
          <div className="p-4 rounded-xl bg-white border border-[#EAECF0] text-[13px] text-[#64748B]">
            Memuat data KRS...
          </div>
        )}

        {/* PERIODE BELUM TERSEDIA */}

        {!loading && !activePeriod && (
          <div className="p-4 rounded-2xl bg-white border border-[#FCD34D] flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0" />
            <p className="text-[13px] text-[#92400E]">
              Belum ada periode akademik aktif. Silakan hubungi koordinator.
            </p>
          </div>
        )}

        {/* PENDAFTARAN TUTUP */}

        {!loading && activePeriod && !registrationOpen && (
          <div className="p-4 rounded-2xl bg-white border border-[#FCD34D] flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#B45309] shrink-0" />
            <div>
              <p className="text-[13px] font-semibold text-[#B45309]">
                Pendaftaran KRS Sedang Tidak Dibuka
              </p>
              <p className="text-[13px] text-[#0F172A] mt-0.5">
                Status periode: {activePeriod.status_pendaftaran}.
                Anda dapat melihat data KRS, tetapi belum dapat mengirim perubahan.
              </p>
            </div>
          </div>
        )}

        {/* KRS DITOLAK */}

        {krs?.status === 'ditolak' && (
          <div className="p-4 rounded-2xl bg-white border border-[#FCA5A5] flex items-start gap-3">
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

        {/* KRS MENUNGGU */}

        {krs?.status === 'menunggu_verifikasi' && (
          <div className="p-4 rounded-2xl bg-white border border-[#FCD34D] flex items-center justify-between gap-4">
            <p className="text-[13px] text-[#0F172A]">
              <span className="font-semibold text-[#B45309]">
                Menunggu Verifikasi:
              </span>{' '}
              Pemilihan shift praktikum akan terbuka otomatis setelah Koordinator Asisten menyetujui KRS Anda.
            </p>
            <StatusBadge status="menunggu_verifikasi" />
          </div>
        )}

        {/* KRS TERVERIFIKASI */}

        {isVerified && (
          <div className="p-4 rounded-2xl bg-white border border-[#6EE7B7] flex items-start gap-3">
            <Check className="w-5 h-5 text-[#047857] shrink-0" />
            <p className="text-[13px] text-[#047857]">
              KRS Anda sudah terverifikasi. Data tidak dapat diubah melalui halaman ini.
            </p>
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

        {/* FORM KRS */}

        {!loading && activePeriod && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

            {/* LEFT: MATA PRAKTIKUM */}

            <div className="lg:col-span-4 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4">
              <div>
                <h2 className="text-[15px] font-semibold text-[#0F172A]">
                  1. Mata Praktikum Diambil
                </h2>
                <p className="text-[12px] text-[#64748B] mt-0.5">
                  Centang praktikum yang tercantum pada KRS Anda semester ini.
                </p>
              </div>

              <div className="divide-y divide-[#E2E8F0] border border-[#EAECF0] rounded-lg overflow-hidden">
                {mataPraktikum.map((mp) => {
                  const checked = selectedMp.includes(Number(mp.id_mp));

                  return (
                    <button
                      key={mp.id_mp}
                      type="button"
                      disabled={!canEdit}
                      onClick={() => toggleMp(Number(mp.id_mp))}
                      className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors ${checked
                        ? 'bg-white border-[#0E4D53]'
                        : 'bg-white hover:bg-slate-50'
                        } disabled:opacity-60`}
                    >
                      <span
                        className={`w-5 h-5 rounded flex items-center justify-center border shrink-0 ${checked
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

                {mataPraktikum.length === 0 && (
                  <p className="p-4 text-[12px] text-[#64748B]">
                    Belum ada mata praktikum tersedia.
                  </p>
                )}
              </div>
            </div>

            {/* RIGHT: JADWAL KULIAH REGULER */}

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

                {/* FORM TAMBAH JADWAL */}

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3.5 rounded-xl bg-white border border-[#EAECF0] items-end">
                  <div className="sm:col-span-8">
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Mata Kuliah
                    </label>

                    <input
                      type="text"
                      value={newMk}
                      disabled={!canEdit}
                      onChange={(e) => setNewMk(e.target.value)}
                      placeholder="mis. Etika Profesi TI"
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Hari
                    </label>

                    <select
                      value={newHari}
                      disabled={!canEdit}
                      onChange={(e) => setNewHari(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                    >
                      {DAYS.map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Jam Mulai
                    </label>

                    <input
                      type="time"
                      value={newMulai}
                      disabled={!canEdit}
                      onChange={(e) => setNewMulai(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Jam Selesai
                    </label>

                    <input
                      type="time"
                      value={newSelesai}
                      disabled={!canEdit}
                      onChange={(e) => setNewSelesai(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                    />
                  </div>

                  <div className="sm:col-span-4">
                    <button
                      type="button"
                      onClick={handleAddRow}
                      disabled={!canEdit}
                      className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[13px] font-semibold"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Tambah Jadwal</span>
                    </button>
                  </div>
                </div>

                {/* TABEL JADWAL */}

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
                      {kuliahRows.map((row) => (
                        <tr key={row.id_jadwal} className="bg-white">
                          <td className="px-4 py-3 font-medium text-[#0F172A]">
                            {row.nama_mata_kuliah}
                          </td>

                          <td className="px-4 py-3 text-[#64748B]">
                            {row.hari}
                          </td>

                          <td className="px-4 py-3 font-mono text-[12px] text-[#0F172A]">
                            {row.jam_mulai} – {row.jam_selesai}
                          </td>

                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              disabled={!canEdit}
                              onClick={() => handleRemoveRow(row.id_jadwal)}
                              className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline disabled:opacity-40"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))}

                      {kuliahRows.length === 0 && (
                        <tr>
                          <td
                            colSpan="4"
                            className="px-4 py-6 text-center text-[12px] text-[#94A3B8]"
                          >
                            Belum ada jadwal kuliah yang ditambahkan.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* TOMBOL SIMPAN */}

              <div className="pt-4 border-t border-[#EAECF0] flex items-center justify-between gap-4">
                <p className="text-[12px] text-[#64748B]">
                  Pastikan seluruh jadwal kuliah sudah benar sebelum dikirim.
                </p>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={!canEdit || saving}
                  className="px-5 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[13px] font-semibold transition-colors"
                >
                  {saving
                    ? 'Mengirim...'
                    : krs?.status === 'ditolak'
                      ? 'Kirim Ulang KRS untuk Verifikasi'
                      : krs?.status === 'menunggu_verifikasi'
                        ? 'Perbarui & Kirim KRS'
                        : 'Simpan & Kirim KRS'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}