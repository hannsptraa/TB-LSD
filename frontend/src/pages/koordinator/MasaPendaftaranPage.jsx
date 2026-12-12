import React, { useState } from 'react';
import AppShell from '../../components/AppShell';
import { useApp } from '../../context/AppContext';

export default function MasaPendaftaranPage() {
  const { activePeriod, updatePeriode } = useApp();
  const [tahun, setTahun] = useState(activePeriod.tahun_ajaran);
  const [semester, setSemester] = useState(activePeriod.semester);
  const [buka, setBuka] = useState(activePeriod.tanggal_buka);
  const [tutup, setTutup] = useState(activePeriod.tanggal_tutup);
  const [mode, setMode] = useState(activePeriod.mode_override);
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    updatePeriode({
      tahun_ajaran: tahun,
      semester,
      tanggal_buka: buka,
      tanggal_tutup: tutup,
      mode_override: mode
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <AppShell
      eyebrow="PORTAL KOORDINATOR · MASA PENDAFTARAN"
      title="Pengaturan Masa Pendaftaran"
      subtitle="Atur rentang waktu buka-tutup otomatis per semester atau ambil alih secara manual bila diperlukan."
    >
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-5">
          <h2 className="text-[15px] font-semibold text-[#0F172A]">Konfigurasi Periode Aktif</h2>

          {saved && (
            <div className="p-3 rounded-lg bg-white border border-[#EAECF0] border-[#6EE7B7] text-[12px] text-[#047857]">
              Pengaturan periode pendaftaran berhasil disimpan dan dicatat ke log aktivitas.
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0F172A]">Tahun Ajaran</label>
              <input
                type="text"
                value={tahun}
                onChange={(e) => setTahun(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0F172A]">Semester</label>
              <select
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53]"
              >
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0F172A]">Tanggal & Jam Buka</label>
              <input
                type="datetime-local"
                value={buka}
                onChange={(e) => setBuka(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-[12px] font-medium text-[#0F172A]">Tanggal & Jam Tutup</label>
              <input
                type="datetime-local"
                value={tutup}
                onChange={(e) => setTutup(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#CBD5E1] text-[13px] focus:outline-none focus:border-[#0E4D53]"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-lg bg-[#0E4D53] hover:bg-[#09383C] text-white text-[13px] font-semibold"
            >
              Simpan Jadwal Periode
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#EAECF0] rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)] p-6 space-y-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#0F172A]">Kontrol Status (Override)</h2>
            <p className="text-[12px] text-[#64748B] mt-0.5">
              Pilih mode pengoperasian portal pendaftaran saat ini.
            </p>
          </div>

          <div className="space-y-2.5">
            {[
              { id: 'otomatis', title: 'Mode Otomatis', desc: 'Portal buka dan tutup otomatis mengikuti jadwal tanggal di samping.', cls: 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]' },
              { id: 'buka_manual', title: 'Buka Manual Sekarang', desc: 'Buka portal pendaftaran di luar rentang tanggal otomatis.', cls: 'bg-white border-[#0E4D53] ring-1 ring-[#0E4D53]' },
              { id: 'tutup_manual', title: 'Tutup Manual Darurat', desc: 'Hentikan seluruh pendaftaran shift baru seketika.', cls: 'bg-white border-[#EF4444] ring-1 ring-[#EF4444]' }
            ].map((opt) => {
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setMode(opt.id);
                    updatePeriode({ mode_override: opt.id });
                  }}
                  className={`w-full p-4 rounded-lg border text-left transition ${
                    active ? opt.cls : 'bg-white border-[#EAECF0] hover:bg-slate-50'
                  }`}
                >
                  <p className="text-[13px] font-semibold text-[#0F172A]">{opt.title}</p>
                  <p className="text-[12px] text-[#64748B] mt-0.5">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </AppShell>
  );
}
