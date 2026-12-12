import React from 'react';

const STATUS_MAP = {
  terverifikasi: {
    label: 'Terverifikasi',
    cls: 'bg-[#ECFDF5] text-[#065F46]',
    dot: 'bg-[#10B981]'
  },
  disetujui: {
    label: 'Disetujui',
    cls: 'bg-[#ECFDF5] text-[#065F46]',
    dot: 'bg-[#10B981]'
  },
  Tersedia: {
    label: 'Tersedia',
    cls: 'bg-[#ECFDF5] text-[#065F46]',
    dot: 'bg-[#10B981]'
  },
  rekomendasi: {
    label: 'Rekomendasi',
    cls: 'bg-[#E6F4F1] text-[#0E4D53]',
    dot: 'bg-[#0E4D53]'
  },
  menunggu_verifikasi: {
    label: 'Menunggu Verifikasi',
    cls: 'bg-[#FEF3C7] text-[#92400E]',
    dot: 'bg-[#F59E0B]'
  },
  menunggu: {
    label: 'Menunggu',
    cls: 'bg-[#FEF3C7] text-[#92400E]',
    dot: 'bg-[#F59E0B]'
  },
  ditolak: {
    label: 'Ditolak',
    cls: 'bg-[#FEE2E2] text-[#991B1B]',
    dot: 'bg-[#EF4444]'
  },
  Penuh: {
    label: 'Kuota Penuh',
    cls: 'bg-[#FEE2E2] text-[#991B1B]',
    dot: 'bg-[#EF4444]'
  },
  bentrok: {
    label: 'Bentrok Kuliah',
    cls: 'bg-[#FEE2E2] text-[#991B1B]',
    dot: 'bg-[#EF4444]'
  },
  aktif: {
    label: 'Periode Dibuka',
    cls: 'bg-[#E6F4F1] text-[#0E4D53]',
    dot: 'bg-[#0E4D53]'
  },
  tutup: {
    label: 'Periode Ditutup',
    cls: 'bg-[#FEE2E2] text-[#991B1B]',
    dot: 'bg-[#EF4444]'
  }
};

export default function StatusBadge({ status, customLabel }) {
  const cfg = STATUS_MAP[status] || {
    label: customLabel || status,
    cls: 'bg-[#F1F5F9] text-[#334155]',
    dot: 'bg-[#64748B]'
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${cfg.cls}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />
      <span>{customLabel || cfg.label}</span>
    </span>
  );
}
