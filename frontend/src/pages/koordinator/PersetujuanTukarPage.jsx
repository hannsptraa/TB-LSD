
import React, {
  useState,
  useEffect,
  useCallback
} from 'react';

import { ArrowRight, RefreshCw } from 'lucide-react';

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
// HALAMAN PERSETUJUAN TUKAR SHIFT
// ======================================================

export default function PersetujuanTukarPage() {
  const [requests, setRequests] = useState([]);
  const [notes, setNotes] = useState({});

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const [feedback, setFeedback] = useState(null);

  // ==================================================
  // LOAD PENGAJUAN DARI MYSQL
  // ==================================================

  const loadRequests = useCallback(async (showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }

    try {
      const result = await apiRequest('/tukar-shift/koordinator');

      setRequests(result.data || []);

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
    loadRequests();
  }, [loadRequests]);

  // ==================================================
  // SETUJUI / TOLAK PENGAJUAN
  // ==================================================

  const handleDecision = async (idPengajuan, approve) => {
    const note = notes[idPengajuan] || '';

    if (!approve && !note.trim()) {
      setFeedback({
        type: 'error',
        msg: 'Catatan keputusan wajib diisi saat menolak pengajuan tukar shift.'
      });
      return;
    }

    setFeedback(null);
    setBusyId(idPengajuan);

    try {
      const result = await apiRequest(
        `/tukar-shift/koordinator/${idPengajuan}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            approve,
            catatan_keputusan: note.trim()
          })
        }
      );

      setFeedback({
        type: 'success',
        msg: result.message
      });

      setNotes((previous) => ({
        ...previous,
        [idPengajuan]: ''
      }));

      await loadRequests(false);

    } catch (err) {
      setFeedback({
        type: 'error',
        msg: err.message
      });

    } finally {
      setBusyId(null);
    }
  };

  // ==================================================
  // RENDER
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · TUKAR SHIFT"
      title="Persetujuan Pertukaran Shift"
      subtitle="Tinjau alasan mahasiswa, pastikan kuota shift tujuan tersedia, lalu tetapkan keputusan."
      headerRight={
        <button
          type="button"
          onClick={() => loadRequests()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#CBD5E1] text-[12px] font-semibold text-[#334155] hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Muat Ulang
        </button>
      }
    >
      <div className="space-y-5">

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

        {/* LOADING */}

        {loading && (
          <div className="p-5 rounded-2xl bg-white border border-[#EAECF0] text-[13px] text-[#64748B]">
            Memuat daftar pengajuan tukar shift...
          </div>
        )}

        {/* DAFTAR PENGAJUAN */}

        {!loading && requests.length === 0 && (
          <div className="p-5 rounded-2xl bg-white border border-[#EAECF0] text-[13px] text-[#64748B]">
            Belum ada pengajuan tukar shift.
          </div>
        )}

        {!loading && requests.map((sw) => {
          const isPending = sw.status === 'menunggu';
          const isBusy = busyId === sw.id_pengajuan;

          return (
            <div
              key={sw.id_pengajuan}
              className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-4"
            >

              {/* IDENTITAS MAHASISWA */}

              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="text-[16px] font-bold text-[#0F172A]">
                    Pengajuan #{sw.id_pengajuan} · {sw.mahasiswa.nama} ({sw.mahasiswa.nomor_induk})
                  </h3>

                  <p className="text-[12px] text-[#64748B]">
                    {sw.nama_mp} · Diajukan {new Date(sw.created_at).toLocaleString('id-ID')}
                  </p>
                </div>

                <StatusBadge status={sw.status} />
              </div>

              {/* SHIFT ASAL DAN TUJUAN */}

              <div className="grid grid-cols-1 md:grid-cols-11 gap-3 items-center">

                <div className="md:col-span-5 p-4 rounded-lg bg-white border border-[#EAECF0]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    SHIFT ASAL
                  </p>

                  <p className="text-[14px] font-bold text-[#0F172A] mt-0.5">
                    Shift {sw.asal.id_shift} — {sw.asal.hari}, {sw.asal.jam_mulai}–{sw.asal.jam_selesai}
                  </p>

                  <p className="text-[12px] text-[#64748B]">
                    {sw.asal.nama_ruang}
                  </p>
                </div>

                <div className="md:col-span-1 flex justify-center">
                  <ArrowRight className="w-5 h-5 text-[#0E4D53]" />
                </div>

                <div className="md:col-span-5 p-4 rounded-lg bg-white border border-[#0E4D53]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#0E4D53]">
                    SHIFT TUJUAN DIMINTA
                  </p>

                  <p className="text-[14px] font-bold text-[#0E4D53] mt-0.5">
                    Shift {sw.tujuan.id_shift} — {sw.tujuan.hari}, {sw.tujuan.jam_mulai}–{sw.tujuan.jam_selesai}
                  </p>

                  <p className="text-[12px] text-[#047857] font-medium">
                    {sw.tujuan.nama_ruang} · Sisa {sw.tujuan.sisa_kuota} dari {sw.tujuan.kuota} kursi
                  </p>
                </div>

              </div>

              {/* ALASAN MAHASISWA */}

              <div className="p-3.5 rounded-lg bg-white border border-[#EAECF0]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                  ALASAN MAHASISWA
                </p>

                <p className="text-[13px] text-[#0F172A] mt-0.5">
                  “{sw.alasan}”
                </p>
              </div>

              {/* KEPUTUSAN */}

              {isPending ? (
                <div className="flex flex-col sm:flex-row gap-3 pt-1">

                  <input
                    type="text"
                    maxLength={255}
                    value={notes[sw.id_pengajuan] || ''}
                    disabled={isBusy}
                    onChange={(e) =>
                      setNotes({
                        ...notes,
                        [sw.id_pengajuan]: e.target.value
                      })
                    }
                    placeholder="Catatan keputusan (wajib diisi bila menolak)..."
                    className="flex-1 px-3.5 py-2 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53] disabled:bg-slate-100"
                  />

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handleDecision(sw.id_pengajuan, false)
                    }
                    className="px-4 py-2 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] text-white text-[13px] font-semibold shrink-0 disabled:opacity-50"
                  >
                    {isBusy ? 'Memproses...' : 'Tolak'}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() =>
                      handleDecision(sw.id_pengajuan, true)
                    }
                    className="px-4 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold shrink-0 disabled:opacity-50"
                  >
                    {isBusy ? 'Memproses...' : 'Setujui & Pindahkan Shift'}
                  </button>

                </div>
              ) : (
                <p className="text-[12px] text-[#64748B]">
                  Catatan keputusan:{' '}
                  <span className="text-[#0F172A] font-medium">
                    {sw.catatan_keputusan || '-'}
                  </span>
                </p>
              )}

            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
