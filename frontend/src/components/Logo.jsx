import React from 'react';

export function FlaskMark({ size = 32, variant = 'light' }) {
  const strokeCol = variant === 'dark' ? '#FFFFFF' : '#0E4D53';
  const checkBg = variant === 'dark' ? '#0E4D53' : '#FFFFFF';
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M36 20H44.5C49.2 20 52.5 23 52.5 27.2C52.5 31.4 49.2 34.4 44.5 34.4H42.5" stroke="#14B8A6" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M40.5 29.5L48.8 44.2C51.1 48.3 48.6 53.5 43.4 53.5H35.5" stroke="#14B8A6" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M20.5 11H37.5" stroke={strokeCol} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M34.5 11V30.5" stroke={strokeCol} strokeWidth="4.2" strokeLinecap="round" />
      <path d="M23.5 11V22.5L12.5 43C10 47.7 13 53.5 18.5 53.5H25.5C30.8 53.5 34.5 49.8 34.5 44V39.5" stroke={strokeCol} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M26 33.5H30" stroke={strokeCol} strokeWidth="3" strokeLinecap="round" />
      <path d="M22.5 39.8H29.8" stroke={strokeCol} strokeWidth="3" strokeLinecap="round" />
      <path d="M19.5 46H29" stroke={strokeCol} strokeWidth="3" strokeLinecap="round" />
      <circle cx="34.5" cy="35" r="4.6" fill={checkBg} stroke={strokeCol} strokeWidth="2.6" />
      <path d="M32.7 35.1L34 36.4L36.5 33.8" stroke={strokeCol} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function BrandLockup({ theme = 'dark', size = 'md' }) {
  const isDark = theme === 'dark';
  const boxSize = size === 'lg' ? 'w-11 h-11 rounded-[10px]' : 'w-9 h-9 rounded-[9px]';
  const markSize = size === 'lg' ? 28 : 24;
  return (
    <div className="flex items-center gap-3 select-none">
      <div className={`${boxSize} bg-white flex items-center justify-center shrink-0 border border-slate-200/70`}>
        <FlaskMark size={markSize} variant="light" />
      </div>
      <span className="text-[18px] font-bold tracking-tight leading-none">
        <span className={isDark ? 'text-white' : 'text-[#0E4D53]'}>Jadwal</span>
        <span className="text-[#14B8A6]">Prak</span>
      </span>
    </div>
  );
}
