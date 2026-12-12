
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Pencil, Plus, X } from 'lucide-react';
import AppShell from '../../components/AppShell';
import StatusBadge from '../../components/StatusBadge';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api';

// Fungsi komunikasi dengan Express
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

export default function KelolaAkunPage() {
  // Data pengguna sekarang diambil dari Express
  const [users, setUsers] = useState([]);

  const [roleFilter, setRoleFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyUserId, setBusyUserId] = useState(null);

  const [form, setForm] = useState({
    nomor_induk: '',
    nama: '',
    email: '',
    role: 'mahasiswa',
    password: ''
  });

  // Mengambil daftar pengguna dari MySQL melalui Express
  const loadUsers = useCallback(async () => {
    setLoading(true);

    try {
      const result = await apiRequest('/users');

      setUsers(result.data || []);
      setError('');

    } catch (err) {
      setError(err.message);

    } finally {
      setLoading(false);
    }
  }, []);

  // Ambil data saat halaman pertama kali dibuka
  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  // Filter role
  const filtered = useMemo(() => {
    return roleFilter === 'all'
      ? users
      : users.filter((u) => u.role === roleFilter);
  }, [users, roleFilter]);

  // Membuka form tambah
  const openAdd = () => {
    setError('');
    setEditingId(null);

    setForm({
      nomor_induk: '',
      nama: '',
      email: '',
      role: 'mahasiswa',
      password: ''
    });

    setShowForm(true);
  };

  // Membuka form edit
  const openEdit = (user) => {
    setError('');
    setEditingId(user.id_user);

    setForm({
      nomor_induk: user.nomor_induk,
      nama: user.nama,
      email: user.email || '',
      role: user.role,
      password: ''
    });

    setShowForm(true);
  };

  // Menyimpan akun baru atau perubahan akun
  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);

    try {
      const url = editingId
        ? `/users/${editingId}`
        : '/users';

      const method = editingId ? 'PUT' : 'POST';

      const payload = {
        ...form,
        nomor_induk: form.nomor_induk.trim(),
        nama: form.nama.trim(),
        email: form.email.trim() || null
      };

      await apiRequest(url, {
        method,
        body: JSON.stringify(payload)
      });

      // Reset form setelah berhasil
      setForm({
        nomor_induk: '',
        nama: '',
        email: '',
        role: 'mahasiswa',
        password: ''
      });

      setEditingId(null);
      setShowForm(false);

      // Ambil ulang data terbaru dari MySQL
      await loadUsers();

    } catch (err) {
      setError(err.message);

    } finally {
      setSaving(false);
    }
  };

  // Mengaktifkan atau menonaktifkan akun
  const handleToggleStatus = async (user) => {
    setError('');
    setBusyUserId(user.id_user);

    const nextStatus = user.status_aktif === 1 ? 0 : 1;

    try {
      await apiRequest(`/users/${user.id_user}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status_aktif: nextStatus
        })
      });

      await loadUsers();

    } catch (err) {
      setError(err.message);

    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · MANAJEMEN AKUN"
      title="Manajemen Akun Pengguna"
      subtitle="Kelola akun Mahasiswa, Koordinator Asisten, dan Kepala Laboratorium serta status aktif akses login."
    >
      <div className="bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">

        {/* Header dan filter */}
        <div className="px-5 py-4 border-b border-[#EAECF0] flex flex-wrap items-center justify-between gap-3">

          <div className="flex flex-wrap gap-2">
            {[
              ['all', `Semua (${users.length})`],
              ['mahasiswa', 'Mahasiswa'],
              ['koordinator', 'Koordinator'],
              ['kepala_lab', 'Kepala Lab']
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setRoleFilter(key)}
                className={`px-3.5 py-1.5 rounded-lg text-[12px] font-semibold border transition ${roleFilter === key
                    ? 'bg-[#0E4D53] text-white border-[#0E4D53]'
                    : 'bg-white text-[#64748B] border-[#EAECF0] hover:text-[#0F172A]'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => showForm ? setShowForm(false) : openAdd()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[12px] font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pengguna</span>
          </button>
        </div>

        {/* Pesan error */}
        {error && (
          <div className="m-4 p-3 rounded-lg border border-[#FCA5A5] text-[12px] text-[#B91C1C] bg-white">
            {error}
          </div>
        )}

        {/* Form tambah / edit */}
        {showForm && (
          <form
            onSubmit={handleSave}
            className="m-4 p-4 rounded-lg bg-white border border-[#EAECF0] space-y-3"
          >
            <div className="flex items-center justify-between">
              <p className="text-[12px] font-semibold text-[#0F172A]">
                {editingId
                  ? 'Edit Data Akun Pengguna'
                  : 'Tambah Akun Pengguna Baru'}
              </p>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="text-[#64748B] hover:text-[#0F172A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-6 gap-3 items-end">

              <input
                type="text"
                placeholder="NIM / NIP"
                required
                maxLength={20}
                value={form.nomor_induk}
                onChange={(e) => setForm({
                  ...form,
                  nomor_induk: e.target.value
                })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />

              <input
                type="text"
                placeholder="Nama Lengkap"
                required
                maxLength={100}
                value={form.nama}
                onChange={(e) => setForm({
                  ...form,
                  nama: e.target.value
                })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />

              <input
                type="email"
                placeholder="Email Kampus (wajib koordinator)"
                required={form.role === 'koordinator'}
                maxLength={100}
                value={form.email}
                onChange={(e) => setForm({
                  ...form,
                  email: e.target.value
                })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />

              <select
                value={form.role}
                onChange={(e) => setForm({
                  ...form,
                  role: e.target.value
                })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              >
                <option value="mahasiswa">Mahasiswa</option>
                <option value="koordinator">Koordinator</option>
                <option value="kepala_lab">Kepala Lab</option>
              </select>

              <input
                type="password"
                placeholder={
                  editingId
                    ? 'Password baru (opsional)'
                    : 'Password (min. 8 karakter)'
                }
                required={!editingId}
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({
                  ...form,
                  password: e.target.value
                })}
                className="px-3 py-2 rounded-lg border border-[#CBD5E1] bg-white text-[12px]"
              />

              <button
                type="submit"
                disabled={saving}
                className="py-2 px-4 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] disabled:opacity-50 text-white text-[12px] font-semibold"
              >
                {saving
                  ? 'Menyimpan...'
                  : editingId
                    ? 'Simpan Perubahan'
                    : 'Simpan'}
              </button>
            </div>

            <p className="text-[11px] text-[#64748B]">
              Email bersifat opsional untuk mahasiswa dan kepala lab.
              Password wajib untuk akun baru dan opsional saat edit.
            </p>
          </form>
        )}

        {/* Tabel pengguna */}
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

              {loading ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-[#64748B]">
                    Memuat data pengguna...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-[#64748B]">
                    Tidak ada data pengguna.
                  </td>
                </tr>
              ) : (
                filtered.map((user) => (
                  <tr key={user.id_user} className="bg-white">

                    <td className="px-4 py-3 font-mono text-[12px] font-medium">
                      {user.nomor_induk}
                    </td>

                    <td className="px-4 py-3 font-medium text-[#0F172A]">
                      {user.nama}
                    </td>

                    <td className="px-4 py-3 text-[#64748B]">
                      {user.email || '-'}
                    </td>

                    <td className="px-4 py-3 capitalize text-[12px] font-medium">
                      {user.role.replace('_', ' ')}
                    </td>

                    <td className="px-4 py-3">
                      <StatusBadge
                        status={user.status_aktif === 1 ? 'terverifikasi' : 'ditolak'}
                        customLabel={user.status_aktif === 1 ? 'Aktif' : 'Nonaktif'}
                      />
                    </td>

                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-3">

                        <button
                          type="button"
                          onClick={() => openEdit(user)}
                          className="inline-flex items-center gap-1 text-[12px] font-medium text-[#0E4D53] hover:underline"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={busyUserId === user.id_user}
                          onClick={() => handleToggleStatus(user)}
                          className="text-[12px] font-semibold text-[#0E4D53] hover:underline disabled:opacity-50"
                        >
                          {busyUserId === user.id_user
                            ? 'Memproses...'
                            : user.status_aktif === 1
                              ? 'Nonaktifkan'
                              : 'Aktifkan'}
                        </button>

                      </div>
                    </td>
                  </tr>
                ))
              )}

            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
