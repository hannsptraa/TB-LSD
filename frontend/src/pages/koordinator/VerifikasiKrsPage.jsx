import React, {
  useState,
  useEffect,
  useCallback
} from 'react';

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
// FORMAT TANGGAL
// ======================================================

function formatDateTime(value) {
  if (!value) return '-';

  return new Date(
    value.replace(' ', 'T')
  ).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// ======================================================
// HALAMAN VERIFIKASI KRS
// ======================================================

export default function VerifikasiKrsPage() {
  const [krsList, setKrsList] = useState([]);
  const [selectedId, setSelectedId] = useState(null);

  const [catatan, setCatatan] = useState('');
  const [feedback, setFeedback] = useState(null);

  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  // ==================================================
  // LOAD DAFTAR KRS DARI MYSQL
  // ==================================================

  const loadKrsList = useCallback(async (showLoading = true) => {
    if (showLoading) setLoading(true);

    try {
      const result = await apiRequest('/krs/verifikasi');

      const rows = result.data?.krs || [];

      setKrsList(rows);

      setSelectedId((previousId) => {
        const previousStillExists = rows.some(
          (item) => Number(item.id_krs) === Number(previousId)
        );

        if (previousStillExists) return previousId;

        const pending = rows.find(
          (item) => item.status === 'menunggu_verifikasi'
        );

        return pending?.id_krs ?? rows[0]?.id_krs ?? null;
      });

    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err.message
      });

    } finally {
      if (showLoading) setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadKrsList();
  }, [loadKrsList]);

  // ==================================================
  // DATA KRS YANG DIPILIH
  // ==================================================

  const selectedKrs =
    krsList.find(
      (item) => Number(item.id_krs) === Number(selectedId)
    ) || null;

  const isPending =
    selectedKrs?.status === 'menunggu_verifikasi';

  const mps = selectedKrs?.mata_praktikum || [];
  const kuliah = selectedKrs?.jadwal_kuliah || [];

  const pendingCount = krsList.filter(
    (item) => item.status === 'menunggu_verifikasi'
  ).length;

  // ==================================================
  // PILIH DATA KRS
  // ==================================================

  const handleSelectKrs = (item) => {
    setSelectedId(item.id_krs);
    setCatatan(item.catatan_verifikasi || '');
    setFeedback(null);
  };

  // ==================================================
  // SETUJUI / TOLAK KRS
  // ==================================================

  const handleAction = async (approve) => {
    if (!selectedKrs || !isPending || processing) return;

    if (!approve && !catatan.trim()) {
      setFeedback({
        type: 'error',
        msg: 'Catatan wajib diisi untuk menolak KRS.'
      });
      return;
    }

    const confirmed = window.confirm(
      approve
        ? `Setujui dan verifikasi KRS ${selectedKrs.nama}?`
        : `Tolak KRS ${selectedKrs.nama} dan minta perbaikan?`
    );

    if (!confirmed) return;

    setProcessing(true);
    setFeedback(null);

    try {
      const result = await apiRequest(
        `/krs/verifikasi/${selectedKrs.id_krs}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            approve,
            catatan_verifikasi: catatan.trim()
          })
        }
      );

      setFeedback({
        type: 'success',
        msg: result.message
      });

      if (approve) {
        setCatatan('');
      }

      await loadKrsList(false);

    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err.message
      });

    } finally {
      setProcessing(false);
    }
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · VERIFIKASI KRS"
      title="Verifikasi Data KRS Mahasiswa"
      subtitle="Cocokkan mata praktikum dan jadwal kuliah mahasiswa dengan daftar kelas resmi sebelum menyetujui."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* LEFT: DAFTAR PENGAJUAN KRS */}

        <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#EAECF0]">
            <h2 className="text-[14px] font-semibold text-[#0F172A]">
              Daftar Pengajuan KRS ({krsList.length} Mahasiswa)
            </h2>

            <p className="text-[11px] text-[#64748B] mt-1">
              {pendingCount} pengajuan menunggu verifikasi
            </p>
          </div>

          {loading ? (
            <div className="p-6 text-center text-[13px] text-[#64748B]">
              Memuat daftar pengajuan...
            </div>
          ) : krsList.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-[#64748B]">
              Belum ada pengajuan KRS pada periode aktif.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {krsList.map((item) => {
                const isActive =
                  Number(item.id_krs) === Number(selectedId);

                return (
                  <button
                    key={item.id_krs}
                    type="button"
                    onClick={() => handleSelectKrs(item)}
                    className={`w-full px-5 py-3.5 text-left flex items-center justify-between gap-3 transition ${isActive
                        ? 'bg-[#F0F7F7] border-l-4 border-[#0E4D53]'
                        : 'bg-white hover:bg-slate-50 border-l-4 border-transparent'
                      }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[13px] font-semibold text-[#0F172A] truncate">
                        {item.nama}
                      </p>

                      <p className="text-[12px] text-[#64748B]">
                        {item.nomor_induk}
                        {' · '}
                        {item.jumlah_praktikum} praktikum
                      </p>
                    </div>

                    <StatusBadge status={item.status} />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT: DETAIL KRS */}

        <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-5">

          {!loading && !selectedKrs && (
            <div className="py-10 text-center">
              <p className="text-[14px] font-semibold text-[#0F172A]">
                Belum ada KRS yang dapat ditampilkan.
              </p>

              <p className="text-[12px] text-[#64748B] mt-1">
                Pengajuan KRS mahasiswa akan muncul di sini.
              </p>
            </div>
          )}

          {loading && !selectedKrs && (
            <div className="py-10 text-center text-[13px] text-[#64748B]">
              Memuat detail KRS...
            </div>
          )}

          {selectedKrs && (
            <>
              {/* IDENTITAS MAHASISWA */}

              <div className="flex items-start justify-between gap-4 border-b border-[#EAECF0] pb-4">
                <div>
                  <h3 className="text-[18px] font-bold text-[#0F172A]">
                    {selectedKrs.nama}
                    {' — NIM '}
                    {selectedKrs.nomor_induk}
                  </h3>

                  <p className="text-[12px] text-[#64748B] mt-1">
                    Dikirim pada {formatDateTime(selectedKrs.created_at)}
                  </p>
                </div>

                <StatusBadge status={selectedKrs.status} />
              </div>

              {/* FEEDBACK */}

              {feedback && (
                <div
                  className={`p-3 rounded-lg border text-[12px] ${feedback.type === 'error'
                      ? 'bg-white border-[#FCA5A5] text-[#B91C1C]'
                      : 'bg-white border-[#6EE7B7] text-[#047857]'
                    }`}
                >
                  {feedback.msg}
                </div>
              )}

              {/* MATA PRAKTIKUM */}

              <div className="p-4 rounded-lg bg-white border border-[#0E4D53] space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0E4D53]">
                  MATA PRAKTIKUM DIAJUKAN
                </p>

                {mps.length > 0 ? (
                  mps.map((item) => (
                    <p
                      key={item.id_mp}
                      className="text-[13px] font-semibold text-[#0F172A]"
                    >
                      • {item.kode_mp} — {item.nama_mp}
                    </p>
                  ))
                ) : (
                  <p className="text-[12px] text-[#64748B]">
                    Tidak ada mata praktikum tercatat.
                  </p>
                )}
              </div>

              {/* JADWAL KULIAH REGULER */}

              <div className="p-4 rounded-lg bg-white border border-[#EAECF0] space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  JADWAL KULIAH REGULER TERCATAT
                </p>

                {kuliah.length > 0 ? (
                  kuliah.map((item) => (
                    <p
                      key={item.id_jadwal}
                      className="text-[13px] text-[#0F172A]"
                    >
                      •{' '}
                      <span className="font-medium">
                        {item.nama_mata_kuliah}
                      </span>
                      {' — '}
                      {item.hari},{' '}
                      {item.jam_mulai}–{item.jam_selesai} WIB
                    </p>
                  ))
                ) : (
                  <p className="text-[12px] text-[#64748B]">
                    Tidak ada jadwal kuliah tercatat.
                  </p>
                )}
              </div>

              {/* CATATAN PENOLAKAN SEBELUMNYA */}

              {selectedKrs.status === 'ditolak' && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200">
                  <p className="text-[11px] font-semibold text-red-700">
                    CATATAN PENOLAKAN SEBELUMNYA
                  </p>

                  <p className="text-[12px] text-red-700 mt-1">
                    {selectedKrs.catatan_verifikasi}
                  </p>
                </div>
              )}

              {/* CATATAN PEMERIKSAAN */}

              <div className="space-y-1.5">
                <label className="block text-[12px] font-medium text-[#0F172A]">
                  Catatan Pemeriksaan (Wajib diisi bila menolak KRS)
                </label>

                <textarea
                  rows={3}
                  value={catatan}
                  disabled={!isPending || processing}
                  onChange={(e) => setCatatan(e.target.value)}
                  maxLength={255}
                  placeholder="Tulis catatan verifikasi atau alasan penolakan..."
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100 disabled:text-slate-500"
                />

                <p className="text-[10px] text-[#94A3B8] text-right">
                  {catatan.length}/255 karakter
                </p>
              </div>

              {/* TOMBOL KEPUTUSAN */}

              {isPending ? (
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleAction(false)}
                    className="px-4 py-2.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] disabled:opacity-50 text-white text-[13px] font-semibold"
                  >
                    {processing ? 'Memproses...' : 'Tolak & Minta Perbaikan'}
                  </button>

                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => handleAction(true)}
                    className="px-4 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[13px] font-semibold"
                  >
                    {processing ? 'Memproses...' : 'Setujui & Verifikasi KRS'}
                  </button>
                </div>
              ) : (
                <div className="pt-3 border-t border-[#EAECF0]">
                  <p className="text-[12px] text-[#64748B]">
                    KRS ini sudah diproses. Keputusan tidak dapat diubah dari halaman ini.
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </AppShell>
  );
}