'use client';

import Link from 'next/link';

const PILLS = [
  { label: '100% Anonymous',  href: '/listings', hoverBg: '#1d4ed8' },
  { label: 'VIT Verified',    href: '/listings', hoverBg: '#15803d' },
  { label: 'Bed Tracking',    href: '/listings', hoverBg: '#7e22ce' },
  { label: 'Anonymous Chat',  href: '/chat',     hoverBg: '#0e7490' },
  { label: 'Private by Design', href: '/listings', hoverBg: '#92400e' },
  { label: 'Safe Community',  href: '/listings', hoverBg: '#9f1239' },
];

export default function FeaturePills() {
  return (
    <div className="max-w-5xl mx-auto flex flex-wrap gap-4 justify-center">
      {PILLS.map((item) => (
        <Link
          key={item.label}
          href={item.href}
          className="px-8 py-5 rounded-full text-xl md:text-2xl font-medium text-slate-200 transition-all duration-300 shadow-lg hover:text-white"
          style={{ background: '#0f172a' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = item.hoverBg; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#0f172a'; }}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
