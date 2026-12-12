import React, { useState, useEffect, useCallback } from 'react';
import AppShell from '../../components/AppShell';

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
// HALAMAN MASA PENDAFTARAN
// ======================================================

export default function MasaPendaftaranPage() {
  const [activePeriod, setActivePeriod] = useState(null);

  const [tahun, setTahun] = useState('');
  const [semester, setSemester] = useState('Ganjil');
  const [buka, setBuka] = useState('');
  const [tutup, setTutup] = useState('');
  const [mode, setMode] = useState('otomatis');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingMode, setSavingMode] = useState(false);

  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  // ==================================================
  // AMBIL PERIODE AKTIF DARI MYSQL
  // ==================================================

  const loadActivePeriod = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const result = await apiRequest('/periode-pendaftaran');

      const period = (result.data || []).find(
        (item) => Number(item.is_aktif) === 1
      );

      if (!period) {
        setActivePeriod(null);
        setError('Belum ada periode pendaftaran yang aktif.');
        return;
      }

      setActivePeriod(period);

      setTahun(period.tahun_ajaran || '');
      setSemester(period.semester || 'Ganjil');

      // Format DATETIME MySQL menjadi format input datetime-local
      setBuka((period.tanggal_buka || '').replace(' ', 'T').slice(0, 16));
      setTutup((period.tanggal_tutup || '').replace(' ', 'T').slice(0, 16));

      setMode(period.mode_override || 'otomatis');

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivePeriod();
  }, [loadActivePeriod]);

  // ==================================================
  // SIMPAN KONFIGURASI PERIODE
  // ==================================================

  const handleSave = async (e) => {
    e.preventDefault();

    if (!activePeriod) {
      setError('Tidak ada periode aktif yang dapat diperbarui.');
      return;
    }

    setSaving(true);
    setError('');
    setSaved(false);

    try {
      const result = await apiRequest(
        `/periode-pendaftaran/${activePeriod.id_periode}`,
        {
          method: 'PUT',
          body: JSON.stringify({
            tahun_ajaran: tahun,
            semester,
            tanggal_buka: buka,
            tanggal_tutup: tutup
          })
        }
      );

      setSaved(true);
      await loadActivePeriod();

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };

  // ==================================================
  // UBAH MODE OVERRIDE
  // ==================================================

  const handleModeChange = async (nextMode) => {
    if (!activePeriod || savingMode) return;

    setSavingMode(true);
    setError('');
    setSaved(false);

    try {
      await apiRequest(
        `/periode-pendaftaran/${activePeriod.id_periode}/mode`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            mode_override: nextMode
          })
        }
      );

      setMode(nextMode);
      setSaved(true);

      await loadActivePeriod();

    } catch (err) {
      setError(err.message);

    } finally {
      setSavingMode(false);
    }
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · MASA PENDAFTARAN"
      title="Pengaturan Masa Pendaftaran"
      subtitle="Atur rentang waktu buka-tutup otomatis per semester atau ambil alih secara manual bila diperlukan."
    >
      <form
        onSubmit={handleSave}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* KONFIGURASI PERIODE */}

        <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">
            Konfigurasi Periode Aktif
          </h2>

          {loading && (
            <p className="text-xs text-[#64748B]">
              Memuat konfigurasi periode...
            </p>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-[12px] text-red-700">
              {error}
            </div>
          )}

          {saved && (
            <div className="p-3 rounded-lg bg-white border border-[#6EE7B7] text-[12px] text-[#047857]">
              Pengaturan periode pendaftaran berhasil disimpan.
            </div>
          )}

          {activePeriod && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#0F172A]">
                    Tahun Ajaran
                  </label>

                  <input
                    type="text"
                    required
                    maxLength={9}
                    value={tahun}
                    disabled={loading || saving}
                    onChange={(e) => setTahun(e.target.value)}
                    placeholder="Contoh: 2026/2027"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#0F172A]">
                    Semester
                  </label>

                  <select
                    value={semester}
                    disabled={loading || saving}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                  >
                    <option value="Ganjil">Ganjil</option>
                    <option value="Genap">Genap</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#0F172A]">
                    Tanggal & Jam Buka
                  </label>

                  <input
                    type="datetime-local"
                    required
                    value={buka}
                    disabled={loading || saving}
                    onChange={(e) => setBuka(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[12px] font-medium text-[#0F172A]">
                    Tanggal & Jam Tutup
                  </label>

                  <input
                    type="datetime-local"
                    required
                    min={buka || undefined}
                    value={tutup}
                    disabled={loading || saving}
                    onChange={(e) => setTutup(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={saving || loading}
                  className="px-5 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[13px] font-semibold"
                >
                  {saving ? 'Menyimpan...' : 'Simpan Jadwal Periode'}
                </button>
              </div>
            </>
          )}
        </div>

        {/* KONTROL OVERRIDE */}

        <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">
              Kontrol Status (Override)
            </h2>

            <p className="text-[12px] text-[#64748B] mt-0.5">
              Pilih mode pengoperasian portal pendaftaran saat ini.
            </p>
          </div>

          {!activePeriod && !loading && (
            <p className="text-xs text-[#64748B]">
              Kontrol belum tersedia karena tidak ada periode aktif.
            </p>
          )}

          <div className="space-y-2.5">
            {[
              {
                id: 'otomatis',
                title: 'Mode Otomatis',
                desc: 'Portal buka dan tutup otomatis mengikuti jadwal tanggal di samping.',
                cls: 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]'
              },
              {
                id: 'buka_manual',
                title: 'Buka Manual Sekarang',
                desc: 'Buka portal pendaftaran di luar rentang tanggal otomatis.',
                cls: 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]'
              },
              {
                id: 'tutup_manual',
                title: 'Tutup Manual Darurat',
                desc: 'Hentikan seluruh pendaftaran shift baru seketika.',
                cls: 'bg-white border-[#EF4444] ring-1 ring-[#EF4444]'
              }
            ].map((opt) => {
              const active = mode === opt.id;

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={!activePeriod || loading || savingMode}
                  onClick={() => handleModeChange(opt.id)}
                  className={`w-full p-4 rounded-lg border text-left transition disabled:opacity-50 ${active
                      ? opt.cls
                      : 'bg-white border-[#EAECF0] hover:bg-slate-50'
                    }`}
                >
                  <p className="text-[13px] font-semibold text-[#0F172A]">
                    {opt.title}
                  </p>

                  <p className="text-[12px] text-[#64748B] mt-0.5">
                    {opt.desc}
                  </p>

                  {savingMode && active && (
                    <p className="text-[11px] text-[#64748B] mt-2">
                      Menyimpan mode...
                    </p>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </AppShell>
  );
}