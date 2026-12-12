import React, {
  useState,
  useEffect,
  useCallback
} from 'react';

import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

const NOTIFICATION_UPDATE_EVENT = 'jadwalprak-notifikasi-updated';


// =====================================================
// API HELPER
// =====================================================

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


// =====================================================
// FORMAT TANGGAL
// =====================================================

const formatDate = (value) => {
  if (!value) return '-';

  const date = new Date(String(value).replace(' ', 'T'));

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });
};


// =====================================================
// RIWAYAT DAN NOTIFIKASI
// =====================================================

export default function RiwayatNotifikasiPage() {
  const [notifications, setNotifications] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [swaps, setSwaps] = useState([]);

  const [unreadCount, setUnreadCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [markingRead, setMarkingRead] = useState(false);
  const [error, setError] = useState('');

  // ==================================================
  // LOAD NOTIFIKASI DAN RIWAYAT
  // ==================================================

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const [notificationResult, historyResult] = await Promise.all([
        apiRequest('/notifikasi/me'),
        apiRequest('/notifikasi/riwayat/me')
      ]);

      setNotifications(
        notificationResult.data?.notifications || []
      );

      setUnreadCount(
        Number(notificationResult.data?.unreadCount) || 0
      );

      setRegistrations(
        historyResult.data?.registrations || []
      );

      setSwaps(
        historyResult.data?.swaps || []
      );

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);


  // ==================================================
  // TANDAI SEMUA NOTIFIKASI SUDAH DIBACA
  // ==================================================

  const handleMarkAllRead = async () => {
    if (unreadCount === 0 || markingRead) {
      return;
    }

    setMarkingRead(true);
    setError('');

    try {
      await apiRequest('/notifikasi/me/baca-semua', {
        method: 'PATCH'
      });

      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          status_baca: 'sudah_dibaca'
        }))
      );

      setUnreadCount(0);

      // Memperbarui badge pada AppShell.
      window.dispatchEvent(
        new Event(NOTIFICATION_UPDATE_EVENT)
      );

    } catch (err) {
      setError(err.message);

    } finally {
      setMarkingRead(false);
    }
  };


  // ==================================================
  // GABUNG RIWAYAT PENDAFTARAN DAN TUKAR SHIFT
  // ==================================================

  const historyItems = [
    ...swaps.map((item) => ({
      ...item,
      type: 'swap'
    })),

    ...registrations.map((item) => ({
      ...item,
      type: 'registration'
    }))
  ].sort((a, b) => {
    return new Date(
      String(b.created_at).replace(' ', 'T')
    ) - new Date(
      String(a.created_at).replace(' ', 'T')
    );
  });


  // ==================================================
  // RENDER UI
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL PRAKTIKAN · RIWAYAT & NOTIFIKASI"
      title="Riwayat Aktivitas & Pusat Notifikasi"
      subtitle="Lacak seluruh pendaftaran shift, keputusan tukar shift, dan pemberitahuan terbaru dari laboratorium."
    >
      {error && (
        <div className="p-3 rounded-lg bg-white border border-[#FCA5A5] text-[12px] text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-[#EAECF0] rounded-2xl p-8 text-center text-[13px] text-[#64748B]">
          Memuat riwayat dan notifikasi...
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* ==========================================
              RIWAYAT AKTIVITAS
          ========================================== */}

          <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">

            <div className="px-5 py-4 border-b border-[#EAECF0]">
              <h2 className="text-[15px] font-semibold text-[#0F172A]">
                Riwayat Pendaftaran & Pengajuan Tukar Shift
              </h2>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">

                <thead>
                  <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    <th className="px-4 py-2.5">Waktu</th>
                    <th className="px-4 py-2.5">Aktivitas</th>
                    <th className="px-4 py-2.5">Rincian</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#E2E8F0] text-[12px]">

                  {historyItems.length === 0 ? (
                    <tr>
                      <td
                        colSpan="4"
                        className="px-4 py-8 text-center text-[#64748B]"
                      >
                        Belum ada riwayat aktivitas.
                      </td>
                    </tr>
                  ) : (
                    historyItems.map((item) => (
                      <tr
                        key={
                          item.type === 'swap'
                            ? `sw-${item.id_pengajuan}`
                            : `rg-${item.id_pendaftaran}`
                        }
                        className="bg-white"
                      >
                        <td className="px-4 py-3 text-[#64748B] whitespace-nowrap">
                          {formatDate(item.created_at)}
                        </td>

                        <td className="px-4 py-3 font-semibold text-[#0F172A]">
                          {item.type === 'swap'
                            ? 'Ajukan Tukar Shift'
                            : 'Daftar Shift Awal'}
                        </td>

                        <td className="px-4 py-3">

                          {item.type === 'swap' ? (
                            <>
                              <p className="text-[#0F172A]">
                                {item.kode_mp} · Shift {item.id_shift_asal}
                                {' '}({item.asal?.hari || '-'} {item.asal?.jam_mulai || '-'})
                                {' → '}
                                Shift {item.id_shift_tujuan}
                                {' '}({item.tujuan?.hari || '-'} {item.tujuan?.jam_mulai || '-'})
                              </p>

                              {item.alasan && (
                                <p className="text-[11px] text-[#64748B] mt-0.5">
                                  Alasan: {item.alasan}
                                </p>
                              )}

                              {item.catatan_keputusan && (
                                <p className="text-[11px] text-[#64748B] mt-0.5">
                                  Keputusan: {item.catatan_keputusan}
                                </p>
                              )}
                            </>
                          ) : (
                            <p className="text-[#0F172A]">
                              {item.kode_mp} · Shift {item.id_shift}
                              {' '}({item.hari} {item.jam_mulai})
                            </p>
                          )}

                        </td>

                        <td className="px-4 py-3">
                          {item.type === 'swap' ? (
                            <StatusBadge status={item.status} />
                          ) : (
                            <StatusBadge
                              status="disetujui"
                              customLabel="Tercatat"
                            />
                          )}
                        </td>
                      </tr>
                    ))
                  )}

                </tbody>
              </table>
            </div>
          </div>


          {/* ==========================================
              PUSAT NOTIFIKASI
          ========================================== */}

          <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-5 space-y-4">

            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#0F172A]">
                  Pusat Notifikasi
                </h2>

                <p className="text-[11px] text-[#64748B] mt-0.5">
                  {unreadCount} notifikasi belum dibaca
                </p>
              </div>

              <button
                type="button"
                onClick={handleMarkAllRead}
                disabled={unreadCount === 0 || markingRead}
                className="text-[12px] font-semibold text-[#0E4D53] hover:underline disabled:text-[#94A3B8] disabled:no-underline"
              >
                {markingRead
                  ? 'Memproses...'
                  : 'Tandai semua dibaca'}
              </button>
            </div>

            <div className="space-y-2.5">

              {notifications.length === 0 ? (
                <div className="py-8 text-center text-[12px] text-[#64748B]">
                  Belum ada notifikasi.
                </div>
              ) : (
                notifications.map((item) => {
                  const unread =
                    item.status_baca === 'belum_dibaca';

                  return (
                    <div
                      key={item.id_notifikasi}
                      className={`p-3.5 rounded-lg border ${unread
                          ? 'bg-white border-[#0E4D53]'
                          : 'bg-white border-[#EAECF0]'
                        }`}
                    >
                      <div className="flex items-start gap-2">

                        {unread && (
                          <span className="w-2 h-2 rounded-full bg-[#14B8A6] mt-1.5 shrink-0" />
                        )}

                        <div className="space-y-1 min-w-0">
                          <p
                            className={`text-[12px] ${unread
                                ? 'font-medium text-[#0F172A]'
                                : 'text-[#64748B]'
                              }`}
                          >
                            {item.pesan}
                          </p>

                          <p className="text-[10px] text-[#94A3B8]">
                            {formatDate(item.created_at)}
                          </p>
                        </div>

                      </div>
                    </div>
                  );
                })
              )}

            </div>
          </div>

        </div>
      )}
    </AppShell>
  );
}