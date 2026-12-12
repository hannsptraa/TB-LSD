import React, { useState } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';
import { useApp } from '../../context/AppContext';

export default function KelolaAkunPage() {
  const { db, toggleUserStatus, addUser, updateUser } = useApp();
  const [roleFilter, setRoleFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    nomor_induk: '',
    nama: '',
    email: '',
    role: 'mahasiswa',
    password: ''
  });

  const filtered = roleFilter === 'all' ? db.users : db.users.filter((u) => u.role === roleFilter);

  const openAdd = () => {
    setError('');
    setEditingId(null);
    setForm({ nomor_induk: '', nama: '', email: '', role: 'mahasiswa', password: '' });
    setShowForm(true);
  };

  const openEdit = (u) => {
    setError('');
    setEditingId(u.id_user);
    setForm({
      nomor_induk: u.nomor_induk,
      nama: u.nama,
      email: u.email,
      role: u.role,
      password: ''
    });
    setShowForm(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    setError('');
    const res = editingId ? updateUser(editingId, form) : addUser(form);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setForm({ nomor_induk: '', nama: '', email: '', role: 'mahasiswa', password: '' });
    setEditingId(null);
    setShowForm(false);
  };

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · MANAJEMEN AKUN"
      title="Manajemen Akun Pengguna"
      subtitle="Kelola akun Mahasiswa, Koordinator Asisten, dan Kepala Laboratorium serta status aktif akses login."
    >
      <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {[
              ['all', `Semua (${db.users.length})`],
              ['mahasiswa', 'Mahasiswa'],
              ['koordinator', 'Koordinator'],
              ['kepala_lab', 'Kepala Lab']
            ].map(([k, lbl]) => (
              <button
                key={k}
                type="button"
                onClick={() => setRoleFilter(k)}
                className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold border transition ${
                  roleFilter === k
                    ? 'bg-[#0E4D53] text-white border-[#0E4D53]'
                    : 'bg-white text-[#64748B] border-[#EAECF0] hover:text-[#0F172A]'
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => (showForm ? setShowForm(false) : openAdd())}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pengguna</span>
          </button>
        </div>

        {error && (
          <div className="m-4 p-3 rounded-lg bg-white border border-[#EAECF0] border-[#FCA5A5] text-[12px] text-[#B91C1C]">
            {error}
          </div>
        )}

        {showForm && (
          <form onSubmit={handleSave} className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-[#0F172A]">
                {editingId ? 'Edit Data Akun Pengguna' : 'Tambah Akun Pengguna Baru'}
              </p>
              <button type="button" onClick={() => setShowForm(false)} className="text-[#64748B] hover:text-[#0F172A]">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">
              <input
                type="text"
                placeholder="NIM / NIP"
                value={form.nomor_induk}
                onChange={(e) => setForm({ ...form, nomor_induk: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />
              <input
                type="text"
                placeholder="Nama Lengkap"
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />
              <input
                type="email"
                placeholder="Email Kampus"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              >
                <option value="mahasiswa">Mahasiswa</option>
                <option value="koordinator">Koordinator</option>
                <option value="kepala_lab">Kepala Lab</option>
              </select>
              <input
                type="password"
                placeholder={editingId ? 'Password baru (opsional)' : 'Password (def: password123)'}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />
              <button type="submit" className="py-2 px-4 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold">
                {editingId ? 'Simpan Perubahan' : 'Simpan'}
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b-2 border-[#EAECF0] text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                <th className="px-4 py-2.5">NIM / NIP</th>
                <th className="px-4 py-2.5">Nama Lengkap</th>
                <th className="px-4 py-2.5">Email Kampus</th>
                <th className="px-4 py-2.5">Peran</th>
                <th className="px-4 py-2.5">Status Akun</th>
                <th className="px-4 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] text-[13px]">
              {filtered.map((u) => (
                <tr key={u.id_user} className="bg-white">
                  <td className="px-4 py-3 font-mono text-[12px] font-medium">{u.nomor_induk}</td>
                  <td className="px-4 py-3 font-medium text-[#0F172A]">{u.nama}</td>
                  <td className="px-4 py-3 text-[#64748B]">{u.email}</td>
                  <td className="px-4 py-3 capitalize text-[12px] font-medium">{u.role.replace('_', ' ')}</td>
                  <td className="px-4 py-3">
                    <StatusBadge
                      status={u.status_aktif === 1 ? 'terverifikasi' : 'ditolak'}
                      customLabel={u.status_aktif === 1 ? 'Aktif' : 'Nonaktif'}
                    />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0E4D53] hover:underline"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleUserStatus(u.id_user)}
                        className="text-[12px] font-semibold text-[#0E4D53] hover:underline"
                      >
                        {u.status_aktif === 1 ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
