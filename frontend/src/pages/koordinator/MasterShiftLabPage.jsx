import React, { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function MasterShiftLabPage() {
  const {
    db,
    shiftsWithQuota,
    addShift,
    updateShift,
    deleteShift,
    addMataPraktikum,
    updateMataPraktikum,
    deleteMataPraktikum,
    addRuangLab,
    updateRuangLab,
    deleteRuangLab
  } = useApp();

  const [tab, setTab] = useState('shift');
  const [error, setError] = useState('');

  // Shift form state
  const [showShiftForm, setShowShiftForm] = useState(false);
  const [editingShiftId, setEditingShiftId] = useState(null);
  const [shiftForm, setShiftForm] = useState({
    id_mp: 1,
    id_ruang: 1,
    hari: 'Jumat',
    jam_mulai: '08:00',
    jam_selesai: '10:00',
    kuota: 10
  });

  // Mata Praktikum form state
  const [showMpForm, setShowMpForm] = useState(false);
  const [editingMpId, setEditingMpId] = useState(null);
  const [mpForm, setMpForm] = useState({ kode_mp: '', nama_mp: '' });

  // Ruang Lab form state
  const [showRuangForm, setShowRuangForm] = useState(false);
  const [editingRuangId, setEditingRuangId] = useState(null);
  const [ruangForm, setRuangForm] = useState({ nama_ruang: '', kapasitas_kursi: 24 });

  const switchTab = (next) => {
    setTab(next);
    setError('');
  };

  // Shift handlers
  const openAddShift = () => {
    setError('');
    setEditingShiftId(null);
    setShiftForm({
      id_mp: db.mata_praktikum[0]?.id_mp || 1,
      id_ruang: db.ruang_lab[0]?.id_ruang || 1,
      hari: 'Jumat',
      jam_mulai: '08:00',
      jam_selesai: '10:00',
      kuota: 10
    });
    setShowShiftForm(true);
  };

  const openEditShift = (s) => {
    setError('');
    setEditingShiftId(s.id_shift);
    setShiftForm({
      id_mp: s.id_mp,
      id_ruang: s.id_ruang,
      hari: s.hari,
      jam_mulai: s.jam_mulai,
      jam_selesai: s.jam_selesai,
      kuota: s.kuota
    });
    setShowShiftForm(true);
  };

  const handleSaveShift = (e) => {
    e.preventDefault();
    setError('');
    const res = editingShiftId
      ? updateShift(editingShiftId, shiftForm)
      : addShift(shiftForm);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowShiftForm(false);
    setEditingShiftId(null);
  };

  const handleDeleteShift = (id_shift) => {
    setError('');
    const res = deleteShift(id_shift);
    if (!res.ok) setError(res.error);
  };

  // Mata Praktikum handlers
  const openAddMp = () => {
    setError('');
    setEditingMpId(null);
    setMpForm({ kode_mp: '', nama_mp: '' });
    setShowMpForm(true);
  };

  const openEditMp = (m) => {
    setError('');
    setEditingMpId(m.id_mp);
    setMpForm({ kode_mp: m.kode_mp, nama_mp: m.nama_mp });
    setShowMpForm(true);
  };

  const handleSaveMp = (e) => {
    e.preventDefault();
    setError('');
    const res = editingMpId
      ? updateMataPraktikum(editingMpId, mpForm)
      : addMataPraktikum(mpForm);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowMpForm(false);
    setEditingMpId(null);
  };

  const handleDeleteMp = (id_mp) => {
    setError('');
    const res = deleteMataPraktikum(id_mp);
    if (!res.ok) setError(res.error);
  };

  // Ruang Lab handlers
  const openAddRuang = () => {
    setError('');
    setEditingRuangId(null);
    setRuangForm({ nama_ruang: '', kapasitas_kursi: 24 });
    setShowRuangForm(true);
  };

  const openEditRuang = (r) => {
    setError('');
    setEditingRuangId(r.id_ruang);
    setRuangForm({ nama_ruang: r.nama_ruang, kapasitas_kursi: r.kapasitas_kursi });
    setShowRuangForm(true);
  };

  const handleSaveRuang = (e) => {
    e.preventDefault();
    setError('');
    const res = editingRuangId
      ? updateRuangLab(editingRuangId, ruangForm)
      : addRuangLab(ruangForm);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setShowRuangForm(false);
    setEditingRuangId(null);
  };

  const handleDeleteRuang = (id_ruang) => {
    setError('');
    const res = deleteRuangLab(id_ruang);
    if (!res.ok) setError(res.error);
  };

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · DATA MASTER"
      title="Data Master Shift, Praktikum & Ruang Lab"
      subtitle="Kelola jadwal shift praktikum, katalog mata praktikum, dan kapasitas kursi ruang laboratorium."
    >
      <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              ['shift', `Jadwal Shift (${shiftsWithQuota.length})`],
              ['mp', `Mata Praktikum (${db.mata_praktikum.length})`],
              ['ruang', `Ruang Lab (${db.ruang_lab.length})`]
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => switchTab(k)}
                className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold border transition ${
                  tab === k
                    ? 'bg-[#0E4D53] text-white border-[#0E4D53]'
                    : 'bg-white text-[#64748B] border-[#EAECF0] hover:text-[#0F172A]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          {tab === 'shift' && (
            <button
              type="button"
              onClick={() => (showShiftForm ? setShowShiftForm(false) : openAddShift())}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Shift</span>
            </button>
          )}

          {tab === 'mp' && (
            <button
              type="button"
              onClick={() => (showMpForm ? setShowMpForm(false) : openAddMp())}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Praktikum</span>
            </button>
          )}

          {tab === 'ruang' && (
            <button
              type="button"
              onClick={() => (showRuangForm ? setShowRuangForm(false) : openAddRuang())}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Ruang Lab</span>
            </button>
          )}
        </div>

        {error && (
          <div className="m-4 p-3 rounded-lg bg-white border border-[#EAECF0] border-[#FCA5A5] text-[12px] text-[#B91C1C]">
            {error}
          </div>
        )}

        {/* FORM SHIFT */}
        {showShiftForm && tab === 'shift' && (
          <form onSubmit={handleSaveShift} className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-[#0F172A]">
                {editingShiftId ? `Edit Shift #${editingShiftId}` : 'Tambah Jadwal Shift Baru'}
              </p>
              <button type="button" onClick={() => setShowShiftForm(false)} className="text-[#64748B] hover:text-[#0F172A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Mata Praktikum</label>
                <select
                  value={shiftForm.id_mp}
                  onChange={(e) => setShiftForm({ ...shiftForm, id_mp: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                >
                  {db.mata_praktikum.map((m) => (
                    <option key={m.id_mp} value={m.id_mp}>{m.kode_mp} · {m.nama_mp}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Ruang Lab</label>
                <select
                  value={shiftForm.id_ruang}
                  onChange={(e) => setShiftForm({ ...shiftForm, id_ruang: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                >
                  {db.ruang_lab.map((r) => (
                    <option key={r.id_ruang} value={r.id_ruang}>{r.nama_ruang} ({r.kapasitas_kursi})</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-1">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Hari</label>
                <select
                  value={shiftForm.hari}
                  onChange={(e) => setShiftForm({ ...shiftForm, hari: e.target.value })}
                  className="w-full px-2 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                >
                  {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Jam Mulai</label>
                <input type="time" value={shiftForm.jam_mulai} onChange={(e) => setShiftForm({ ...shiftForm, jam_mulai: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Jam Selesai</label>
                <input type="time" value={shiftForm.jam_selesai} onChange={(e) => setShiftForm({ ...shiftForm, jam_selesai: e.target.value })} className="w-full px-2.5 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]" />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Kuota</label>
                <input type="number" min="1" max="60" value={shiftForm.kuota} onChange={(e) => setShiftForm({ ...shiftForm, kuota: e.target.value })} className="w-full px-2 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]" />
              </div>
              <button type="submit" className="sm:col-span-1 py-2 px-3 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold">
                {editingShiftId ? 'Simpan' : 'Simpan'}
              </button>
            </div>
          </form>
        )}

        {/* FORM MATA PRAKTIKUM */}
        {showMpForm && tab === 'mp' && (
          <form onSubmit={handleSaveMp} className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-[#0F172A]">
                {editingMpId ? 'Edit Mata Praktikum' : 'Tambah Mata Praktikum Baru'}
              </p>
              <button type="button" onClick={() => setShowMpForm(false)} className="text-[#64748B] hover:text-[#0F172A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Kode Praktikum</label>
                <input
                  type="text"
                  placeholder="mis. PBD"
                  value={mpForm.kode_mp}
                  onChange={(e) => setMpForm({ ...mpForm, kode_mp: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px] uppercase"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Nama Mata Praktikum</label>
                <input
                  type="text"
                  placeholder="mis. Praktikum Basis Data"
                  value={mpForm.nama_mp}
                  onChange={(e) => setMpForm({ ...mpForm, nama_mp: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                />
              </div>
              <button type="submit" className="py-2 px-4 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold">
                {editingMpId ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        )}

        {/* FORM RUANG LAB */}
        {showRuangForm && tab === 'ruang' && (
          <form onSubmit={handleSaveRuang} className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-[#0F172A]">
                {editingRuangId ? 'Edit Ruang Laboratorium' : 'Tambah Ruang Laboratorium Baru'}
              </p>
              <button type="button" onClick={() => setShowRuangForm(false)} className="text-[#64748B] hover:text-[#0F172A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Nama Ruang Lab</label>
                <input
                  type="text"
                  placeholder="mis. Lab Komputer 3"
                  value={ruangForm.nama_ruang}
                  onChange={(e) => setRuangForm({ ...ruangForm, nama_ruang: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-[#64748B] mb-1">Kapasitas Kursi</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={ruangForm.kapasitas_kursi}
                  onChange={(e) => setRuangForm({ ...ruangForm, kapasitas_kursi: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
                />
              </div>
              <button type="submit" className="py-2 px-4 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold">
                {editingRuangId ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        )}

        {/* TABLE SHIFT */}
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
                {shiftsWithQuota.map((s) => (
                  <tr key={s.id_shift} className="bg-white">
                    <td className="px-4 py-3 font-medium text-[#0F172A]">
                      {s.kode_mp} · {s.nama_mp}
                    </td>
                    <td className="px-4 py-3">{s.hari}, {s.jam_mulai} – {s.jam_selesai}</td>
                    <td className="px-4 py-3 text-[#64748B]">{s.nama_ruang}</td>
                    <td className="px-4 py-3 font-medium">{s.terisi} / {s.kuota}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.status_shift} /></td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditShift(s)}
                          className="inline-flex items-center gap-1 text-[12px] text-[#0E4D53] font-medium hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteShift(s.id_shift)}
                          className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TABLE MATA PRAKTIKUM */}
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
                {db.mata_praktikum.map((m) => (
                  <tr key={m.id_mp} className="bg-white">
                    <td className="px-4 py-3 font-semibold text-[#0E4D53]">{m.kode_mp}</td>
                    <td className="px-4 py-3">{m.nama_mp}</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditMp(m)}
                          className="inline-flex items-center gap-1 text-[12px] text-[#0E4D53] font-medium hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMp(m.id_mp)}
                          className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TABLE RUANG LAB */}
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
                {db.ruang_lab.map((r) => (
                  <tr key={r.id_ruang} className="bg-white">
                    <td className="px-4 py-3 font-medium">{r.nama_ruang}</td>
                    <td className="px-4 py-3">{r.kapasitas_kursi} kursi</td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => openEditRuang(r)}
                          className="inline-flex items-center gap-1 text-[12px] text-[#0E4D53] font-medium hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteRuang(r.id_ruang)}
                          className="inline-flex items-center gap-1 text-[12px] text-[#B91C1C] hover:underline"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppShell>
  );
}
