
import React, {
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react';

import { Pencil, Plus, Trash2, X } from 'lucide-react';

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
// MASTER SHIFT LAB PAGE
// ======================================================

export default function MasterShiftLabPage() {

  // Data dari Express dan MySQL
  const [mataPraktikum, setMataPraktikum] = useState([]);
  const [ruangLab, setRuangLab] = useState([]);
  const [shiftsWithQuota, setShiftsWithQuota] = useState([]);

  const [activePeriod, setActivePeriod] = useState(null);
  const [activePeriodWarning, setActivePeriodWarning] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyItem, setBusyItem] = useState('');

  const [tab, setTab] = useState('shift');
  const [error, setError] = useState('');

  // Shift form state
  const [showShiftForm, setShowShiftForm] = useState(false);
  const [editingShiftId, setEditingShiftId] = useState(null);

  const [shiftForm, setShiftForm] = useState({
    id_mp: '',
    id_ruang: '',
    hari: 'Jumat',
    jam_mulai: '08:00',
    jam_selesai: '10:00',
    kuota: 10
  });

  // Mata Praktikum form state
  const [showMpForm, setShowMpForm] = useState(false);
  const [editingMpId, setEditingMpId] = useState(null);

  const [mpForm, setMpForm] = useState({
    kode_mp: '',
    nama_mp: ''
  });

  // Ruang Lab form state
  const [showRuangForm, setShowRuangForm] = useState(false);
  const [editingRuangId, setEditingRuangId] = useState(null);

  const [ruangForm, setRuangForm] = useState({
    nama_ruang: '',
    kapasitas_kursi: 24
  });


  // ==================================================
  // LOAD DATA DARI EXPRESS
  // ==================================================

  const loadMasterData = useCallback(async (showLoading = true) => {

    if (showLoading) {
      setLoading(true);
    }

    try {
      const result = await apiRequest('/master');
      const data = result.data;

      setMataPraktikum(data.mata_praktikum || []);
      setRuangLab(data.ruang_lab || []);
      setShiftsWithQuota(data.shifts || []);

      setActivePeriod(data.activePeriod || null);
      setActivePeriodWarning(data.activePeriodWarning || '');

      setError('');

    } catch (err) {
      setError(err.message);

    } finally {
      if (showLoading) {
        setLoading(false);
      }
    }

  }, []);


  // Load otomatis ketika halaman dibuka
  useEffect(() => {
    loadMasterData();
  }, [loadMasterData]);


  // ==================================================
  // TAB HANDLER
  // ==================================================

  const switchTab = (next) => {
    setTab(next);
    setError('');
  };


  // ==================================================
  // SHIFT HANDLERS
  // ==================================================

  const openAddShift = () => {

    if (!activePeriod) {
      setError(
        activePeriodWarning ||
        'Belum ada periode aktif untuk membuat shift.'
      );
      return;
    }

    if (!mataPraktikum.length || !ruangLab.length) {
      setError(
        'Tambahkan mata praktikum dan ruang laboratorium terlebih dahulu.'
      );
      return;
    }

    setError('');
    setEditingShiftId(null);

    setShiftForm({
      id_mp: mataPraktikum[0].id_mp,
      id_ruang: ruangLab[0].id_ruang,
      hari: 'Jumat',
      jam_mulai: '08:00',
      jam_selesai: '10:00',
      kuota: 10
    });

    setShowShiftForm(true);
  };


  const openEditShift = (shift) => {
    setError('');
    setEditingShiftId(shift.id_shift);

    setShiftForm({
      id_mp: shift.id_mp,
      id_ruang: shift.id_ruang,
      hari: shift.hari,
      jam_mulai: shift.jam_mulai,
      jam_selesai: shift.jam_selesai,
      kuota: shift.kuota
    });

    setShowShiftForm(true);
  };


  const handleSaveShift = async (e) => {
    e.preventDefault();

    setError('');
    setSaving(true);

    try {

      const url = editingShiftId
        ? `/master/shift/${editingShiftId}`
        : '/master/shift';

      const method = editingShiftId ? 'PUT' : 'POST';

      await apiRequest(url, {
        method,
        body: JSON.stringify({
          ...shiftForm,
          id_mp: Number(shiftForm.id_mp),
          id_ruang: Number(shiftForm.id_ruang),
          kuota: Number(shiftForm.kuota)
        })
      });

      setShowShiftForm(false);
      setEditingShiftId(null);

      await loadMasterData(false);

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };


  const handleDeleteShift = async (id_shift) => {

    if (!window.confirm('Yakin ingin menghapus shift ini?')) {
      return;
    }

    setError('');
    setBusyItem(`shift-${id_shift}`);

    try {

      await apiRequest(`/master/shift/${id_shift}`, {
        method: 'DELETE'
      });

      await loadMasterData(false);

    } catch (err) {
      setError(err.message);

    } finally {
      setBusyItem('');
    }
  };


  // ==================================================
  // MATA PRAKTIKUM HANDLERS
  // ==================================================

  const openAddMp = () => {
    setError('');
    setEditingMpId(null);

    setMpForm({
      kode_mp: '',
      nama_mp: ''
    });

    setShowMpForm(true);
  };


  const openEditMp = (mp) => {
    setError('');
    setEditingMpId(mp.id_mp);

    setMpForm({
      kode_mp: mp.kode_mp,
      nama_mp: mp.nama_mp
    });

    setShowMpForm(true);
  };


  const handleSaveMp = async (e) => {
    e.preventDefault();

    setError('');
    setSaving(true);

    try {

      const url = editingMpId
        ? `/master/mata-praktikum/${editingMpId}`
        : '/master/mata-praktikum';

      const method = editingMpId ? 'PUT' : 'POST';

      await apiRequest(url, {
        method,
        body: JSON.stringify(mpForm)
      });

      setShowMpForm(false);
      setEditingMpId(null);

      await loadMasterData(false);

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };


  const handleDeleteMp = async (id_mp) => {

    if (!window.confirm('Yakin ingin menghapus mata praktikum ini?')) {
      return;
    }

    setError('');
    setBusyItem(`mp-${id_mp}`);

    try {

      await apiRequest(`/master/mata-praktikum/${id_mp}`, {
        method: 'DELETE'
      });

      await loadMasterData(false);

    } catch (err) {
      setError(err.message);

    } finally {
      setBusyItem('');
    }
  };


  // ==================================================
  // RUANG LAB HANDLERS
  // ==================================================

  const openAddRuang = () => {
    setError('');
    setEditingRuangId(null);

    setRuangForm({
      nama_ruang: '',
      kapasitas_kursi: 24
    });

    setShowRuangForm(true);
  };


  const openEditRuang = (ruang) => {
    setError('');
    setEditingRuangId(ruang.id_ruang);

    setRuangForm({
      nama_ruang: ruang.nama_ruang,
      kapasitas_kursi: ruang.kapasitas_kursi
    });

    setShowRuangForm(true);
  };


  const handleSaveRuang = async (e) => {
    e.preventDefault();

    setError('');
    setSaving(true);

    try {

      const url = editingRuangId
        ? `/master/ruang-lab/${editingRuangId}`
        : '/master/ruang-lab';

      const method = editingRuangId ? 'PUT' : 'POST';

      await apiRequest(url, {
        method,
        body: JSON.stringify({
          ...ruangForm,
          kapasitas_kursi: Number(ruangForm.kapasitas_kursi)
        })
      });

      setShowRuangForm(false);
      setEditingRuangId(null);

      await loadMasterData(false);

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };


  const handleDeleteRuang = async (id_ruang) => {

    if (!window.confirm('Yakin ingin menghapus ruang laboratorium ini?')) {
      return;
    }

    setError('');
    setBusyItem(`ruang-${id_ruang}`);

    try {

      await apiRequest(`/master/ruang-lab/${id_ruang}`, {
        method: 'DELETE'
      });

      await loadMasterData(false);

    } catch (err) {
      setError(err.message);

    } finally {
      setBusyItem('');
    }
  };


  // Jumlah shift yang ditampilkan
  const totalShift = useMemo(
    () => shiftsWithQuota.length,
    [shiftsWithQuota]
  );


  // ==================================================
  // RENDER UI
  // ==================================================

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · DATA MASTER"
      title="Data Master Shift, Praktikum & Ruang Lab"
      subtitle="Kelola jadwal shift praktikum, katalog mata praktikum, dan kapasitas kursi ruang laboratorium."
    >

      <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">

        {/* HEADER DAN TAB */}
        <div className="px-5 py-4 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">

          <div className="flex flex-wrap gap-2">

            {[
              ['shift', `Jadwal Shift (${totalShift})`],
              ['mp', `Mata Praktikum (${mataPraktikum.length})`],
              ['ruang', `Ruang Lab (${ruangLab.length})`]
            ].map(([key, label]) => (

              <button
                key={key}
                type="button"
                onClick={() => switchTab(key)}
                className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold border transition ${tab === key
                    ? 'bg-[#0E4D53] text-white border-[#0E4D53]'
                    : 'bg-white text-[#64748B] border-[#EAECF0] hover:text-[#0F172A]'
                  }`}
              >
                {label}
              </button>

            ))}

          </div>


          {tab === 'shift' && (
            <button
              type="button"
              onClick={() =>
                showShiftForm
                  ? setShowShiftForm(false)
                  : openAddShift()
              }
              disabled={!activePeriod || saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[12px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Shift</span>
            </button>
          )}


          {tab === 'mp' && (
            <button
              type="button"
              onClick={() =>
                showMpForm
                  ? setShowMpForm(false)
                  : openAddMp()
              }
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[12px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Praktikum</span>
            </button>
          )}


          {tab === 'ruang' && (
            <button
              type="button"
              onClick={() =>
                showRuangForm
                  ? setShowRuangForm(false)
                  : openAddRuang()
              }
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[12px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Ruang Lab</span>
            </button>
          )}

        </div>


        {/* INFORMASI PERIODE AKTIF */}
        {tab === 'shift' && (
          <div className="px-5 py-3 border-b border-[#EAECF0] bg-[#F8FAFC] text-[12px] text-[#64748B]">

            {activePeriod ? (
              <>
                Periode aktif:
                <span className="ml-1 font-semibold text-[#0F172A]">
                  {activePeriod.tahun_ajaran} · {activePeriod.semester}
                </span>
              </>
            ) : (
              <span className="text-[#B91C1C]">
                {activePeriodWarning || 'Periode aktif belum tersedia.'}
              </span>
            )}

          </div>
        )}


        {/* ERROR MESSAGE */}
        {error && (
          <div className="m-4 p-3 rounded-lg bg-white border border-[#FCA5A5] text-[12px] text-[#B91C1C]">
            {error}
          </div>
        )}


        {/* LOADING */}
        {loading && (
          <div className="px-5 py-8 text-center text-[13px] text-[#64748B]">
            Memuat data dari database...
          </div>
        )}


        {!loading && (
          <>

            {/* ==========================================
                FORM SHIFT
            ========================================== */}

            {showShiftForm && tab === 'shift' && (

              <form
                onSubmit={handleSaveShift}
                className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3"
              >

                <div className="flex items-center justify-between">

                  <p className="text-[12px] font-semibold text-[#0F172A]">
                    {editingShiftId
                      ? `Edit Shift #${editingShiftId}`
                      : 'Tambah Jadwal Shift Baru'}
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowShiftForm(false)}
                    className="text-[#64748B] hover:text-[#0F172A]"
                  >
                    <X className="w-4 h-4" />
                  </button>

                </div>


                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">

                  <div className="sm:col-span-3">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Mata Praktikum
                    </label>

                    <select
                      required
                      value={shiftForm.id_mp}
                      onChange={(e) =>
                        setShiftForm({
                          ...shiftForm,
                          id_mp: Number(e.target.value)
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    >

                      {mataPraktikum.map((mp) => (
                        <option key={mp.id_mp} value={mp.id_mp}>
                          {mp.kode_mp} · {mp.nama_mp}
                        </option>
                      ))}

                    </select>

                  </div>


                  <div className="sm:col-span-2">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Ruang Lab
                    </label>

                    <select
                      required
                      value={shiftForm.id_ruang}
                      onChange={(e) =>
                        setShiftForm({
                          ...shiftForm,
                          id_ruang: Number(e.target.value)
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    >

                      {ruangLab.map((ruang) => (
                        <option
                          key={ruang.id_ruang}
                          value={ruang.id_ruang}
                        >
                          {ruang.nama_ruang} ({ruang.kapasitas_kursi})
                        </option>
                      ))}

                    </select>

                  </div>


                  <div className="sm:col-span-1">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Hari
                    </label>

                    <select
                      value={shiftForm.hari}
                      onChange={(e) =>
                        setShiftForm({
                          ...shiftForm,
                          hari: e.target.value
                        })
                      }
                      className="w-full px-2 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    >

                      {[
                        'Senin',
                        'Selasa',
                        'Rabu',
                        'Kamis',
                        'Jumat',
                        'Sabtu'
                      ].map((day) => (
                        <option key={day} value={day}>
                          {day}
                        </option>
                      ))}

                    </select>

                  </div>


                  <div className="sm:col-span-2">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Jam Mulai
                    </label>

                    <input
                      type="time"
                      required
                      value={shiftForm.jam_mulai}
                      onChange={(e) =>
                        setShiftForm({
                          ...shiftForm,
                          jam_mulai: e.target.value
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    />

                  </div>


                  <div className="sm:col-span-2">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Jam Selesai
                    </label>

                    <input
                      type="time"
                      required
                      value={shiftForm.jam_selesai}
                      onChange={(e) =>
                        setShiftForm({
                          ...shiftForm,
                          jam_selesai: e.target.value
                        })
                      }
                      className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    />

                  </div>


                  <div className="sm:col-span-1">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Kuota
                    </label>

                    <input
                      type="number"
                      required
                      min="1"
                      max="60"
                      value={shiftForm.kuota}
                      onChange={(e) =>
                        setShiftForm({
                          ...shiftForm,
                          kuota: e.target.value
                        })
                      }
                      className="w-full px-2 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    />

                  </div>


                  <button
                    type="submit"
                    disabled={saving}
                    className="sm:col-span-1 py-2 px-3 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[12px] font-semibold"
                  >
                    {saving ? '...' : 'Simpan'}
                  </button>

                </div>

              </form>

            )}


            {/* ==========================================
                FORM MATA PRAKTIKUM
            ========================================== */}

            {showMpForm && tab === 'mp' && (

              <form
                onSubmit={handleSaveMp}
                className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3"
              >

                <div className="flex items-center justify-between">

                  <p className="text-[12px] font-semibold text-[#0F172A]">
                    {editingMpId
                      ? 'Edit Mata Praktikum'
                      : 'Tambah Mata Praktikum Baru'}
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowMpForm(false)}
                    className="text-[#64748B] hover:text-[#0F172A]"
                  >
                    <X className="w-4 h-4" />
                  </button>

                </div>


                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">

                  <div>

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Kode Praktikum
                    </label>

                    <input
                      type="text"
                      required
                      maxLength={10}
                      placeholder="mis. PBD"
                      value={mpForm.kode_mp}
                      onChange={(e) =>
                        setMpForm({
                          ...mpForm,
                          kode_mp: e.target.value.toUpperCase()
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px] uppercase"
                    />

                  </div>


                  <div className="sm:col-span-2">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Nama Mata Praktikum
                    </label>

                    <input
                      type="text"
                      required
                      maxLength={100}
                      placeholder="mis. Praktikum Basis Data"
                      value={mpForm.nama_mp}
                      onChange={(e) =>
                        setMpForm({
                          ...mpForm,
                          nama_mp: e.target.value
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    />

                  </div>


                  <button
                    type="submit"
                    disabled={saving}
                    className="py-2 px-4 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[12px] font-semibold"
                  >
                    {saving ? 'Menyimpan...' : editingMpId ? 'Simpan Perubahan' : 'Simpan'}
                  </button>

                </div>

              </form>

            )}


            {/* ==========================================
                FORM RUANG LAB
            ========================================== */}

            {showRuangForm && tab === 'ruang' && (

              <form
                onSubmit={handleSaveRuang}
                className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3"
              >

                <div className="flex items-center justify-between">

                  <p className="text-[12px] font-semibold text-[#0F172A]">
                    {editingRuangId
                      ? 'Edit Ruang Laboratorium'
                      : 'Tambah Ruang Laboratorium Baru'}
                  </p>

                  <button
                    type="button"
                    onClick={() => setShowRuangForm(false)}
                    className="text-[#64748B] hover:text-[#0F172A]"
                  >
                    <X className="w-4 h-4" />
                  </button>

                </div>


                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">

                  <div className="sm:col-span-2">

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Nama Ruang Lab
                    </label>

                    <input
                      type="text"
                      required
                      maxLength={50}
                      placeholder="mis. Lab Komputer 3"
                      value={ruangForm.nama_ruang}
                      onChange={(e) =>
                        setRuangForm({
                          ...ruangForm,
                          nama_ruang: e.target.value
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    />

                  </div>


                  <div>

                    <label className="block text-[11px] font-medium text-[#64748B] mb-1">
                      Kapasitas Kursi
                    </label>

                    <input
                      type="number"
                      required
                      min="1"
                      max="100"
                      value={ruangForm.kapasitas_kursi}
                      onChange={(e) =>
                        setRuangForm({
                          ...ruangForm,
                          kapasitas_kursi: e.target.value
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                    />

                  </div>


                  <button
                    type="submit"
                    disabled={saving}
                    className="py-2 px-4 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[12px] font-semibold"
                  >
                    {saving ? 'Menyimpan...' : editingRuangId ? 'Simpan Perubahan' : 'Simpan'}
                  </button>

                </div>

              </form>

            )}


            {/* ==========================================
                TABLE SHIFT
            ========================================== */}

            {tab === 'shift' && (

              <div className="overflow-x-auto">

                <table className="w-full text-left border-collapse">

                  <thead>
                    <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="px-4 py-2.5">Mata Praktikum</th>
                      <th className="px-4 py-2.5">Hari & Jam</th>
                      <th className="px-4 py-2.5">Ruang Lab</th>
                      <th className="px-4 py-2.5">Kuota</th>
                      <th className="px-4 py-2.5">Status</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>


                  <tbody className="divide-y divide-[#E2E8F0] text-[13px]">

                    {shiftsWithQuota.length === 0 ? (

                      <tr>
                        <td colSpan="6" className="px-4 py-8 text-center text-[#64748B]">
                          Belum ada shift pada periode aktif.
                        </td>
                      </tr>

                    ) : (

                      shiftsWithQuota.map((shift) => (

                        <tr key={shift.id_shift} className="bg-white">

                          <td className="px-4 py-3 font-medium text-[#0F172A]">
                            {shift.kode_mp} · {shift.nama_mp}
                          </td>

                          <td className="px-4 py-3">
                            {shift.hari}, {shift.jam_mulai} – {shift.jam_selesai}
                          </td>

                          <td className="px-4 py-3 text-[#64748B]">
                            {shift.nama_ruang}
                          </td>

                          <td className="px-4 py-3 font-medium">
                            {shift.terisi} / {shift.kuota}
                          </td>

                          <td className="px-4 py-3">
                            <StatusBadge status={shift.status_shift} />
                          </td>

                          <td className="px-4 py-3 text-right">

                            <div className="inline-flex items-center gap-3">

                              <button
                                type="button"
                                onClick={() => openEditShift(shift)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#0E4D53] font-medium hover:underline"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit
                              </button>

                              <button
                                type="button"
                                disabled={busyItem === `shift-${shift.id_shift}`}
                                onClick={() => handleDeleteShift(shift.id_shift)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Hapus
                              </button>

                            </div>

                          </td>

                        </tr>

                      ))

                    )}

                  </tbody>

                </table>

              </div>

            )}


            {/* ==========================================
                TABLE MATA PRAKTIKUM
            ========================================== */}

            {tab === 'mp' && (

              <div className="overflow-x-auto">

                <table className="w-full text-left border-collapse">

                  <thead>
                    <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="px-4 py-2.5">Kode</th>
                      <th className="px-4 py-2.5">Nama Mata Praktikum</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>


                  <tbody className="divide-y divide-[#E2E8F0] text-[13px]">

                    {mataPraktikum.length === 0 ? (

                      <tr>
                        <td colSpan="3" className="px-4 py-8 text-center text-[#64748B]">
                          Belum ada mata praktikum.
                        </td>
                      </tr>

                    ) : (

                      mataPraktikum.map((mp) => (

                        <tr key={mp.id_mp} className="bg-white">

                          <td className="px-4 py-3 font-semibold text-[#0E4D53]">
                            {mp.kode_mp}
                          </td>

                          <td className="px-4 py-3">
                            {mp.nama_mp}
                          </td>

                          <td className="px-4 py-3 text-right">

                            <div className="inline-flex items-center gap-3">

                              <button
                                type="button"
                                onClick={() => openEditMp(mp)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#0E4D53] font-medium hover:underline"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit
                              </button>

                              <button
                                type="button"
                                disabled={busyItem === `mp-${mp.id_mp}`}
                                onClick={() => handleDeleteMp(mp.id_mp)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Hapus
                              </button>

                            </div>

                          </td>

                        </tr>

                      ))

                    )}

                  </tbody>

                </table>

              </div>

            )}


            {/* ==========================================
                TABLE RUANG LAB
            ========================================== */}

            {tab === 'ruang' && (

              <div className="overflow-x-auto">

                <table className="w-full text-left border-collapse">

                  <thead>
                    <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                      <th className="px-4 py-2.5">Nama Ruang Lab</th>
                      <th className="px-4 py-2.5">Kapasitas Kursi</th>
                      <th className="px-4 py-2.5 text-right">Aksi</th>
                    </tr>
                  </thead>


                  <tbody className="divide-y divide-[#E2E8F0] text-[13px]">

                    {ruangLab.length === 0 ? (

                      <tr>
                        <td colSpan="3" className="px-4 py-8 text-center text-[#64748B]">
                          Belum ada ruang laboratorium.
                        </td>
                      </tr>

                    ) : (

                      ruangLab.map((ruang) => (

                        <tr key={ruang.id_ruang} className="bg-white">

                          <td className="px-4 py-3 font-medium">
                            {ruang.nama_ruang}
                          </td>

                          <td className="px-4 py-3">
                            {ruang.kapasitas_kursi} kursi
                          </td>

                          <td className="px-4 py-3 text-right">

                            <div className="inline-flex items-center gap-3">

                              <button
                                type="button"
                                onClick={() => openEditRuang(ruang)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#0E4D53] font-medium hover:underline"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                Edit
                              </button>

                              <button
                                type="button"
                                disabled={busyItem === `ruang-${ruang.id_ruang}`}
                                onClick={() => handleDeleteRuang(ruang.id_ruang)}
                                className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Hapus
                              </button>

                            </div>

                          </td>

                        </tr>

                      ))

                    )}

                  </tbody>

                </table>

              </div>

            )}

          </>
        )}

      </div>

    </AppShell>
  );
}
