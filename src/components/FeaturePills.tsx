'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const PILLS = [
  { label: '100% Anonymous',   href: '/listings', hoverBg: '#1d4ed8', hoverBorder: '#3b82f6' },
  { label: 'VIT Verified',     href: '/listings', hoverBg: '#15803d', hoverBorder: '#22c55e' },
  { label: 'Bed Tracking',     href: '/listings', hoverBg: '#7e22ce', hoverBorder: '#a855f7' },
  { label: 'Anonymous Chat',   href: '/chat',     hoverBg: '#0e7490', hoverBorder: '#22d3ee' },
  { label: 'Private by Design',href: '/listings', hoverBg: '#92400e', hoverBorder: '#f97316' },
  { label: 'Safe Community',   href: '/listings', hoverBg: '#9f1239', hoverBorder: '#f43f5e' },
];

const BASE_BG     = '#0f172a';
const BASE_BORDER = '#334155';

export default function FeaturePills() {
  const pillRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pills = pillRefs.current.filter(Boolean) as HTMLAnchorElement[];
    if (!pills.length) return;

    gsap.set(pills, { scale: 0, transformOrigin: '50% 50%', autoAlpha: 0 });

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          pills.forEach((pill, i) => {
            gsap.to(pill, {
              scale: 1,
              autoAlpha: 1,
              duration: 0.5,
              delay: i * 0.1 + gsap.utils.random(-0.03, 0.03),
              ease: 'back.out(1.5)',
            });
          });
          observer.disconnect();
        }
      },
      { threshold: 0.2 }
    );

    if (wrapperRef.current) observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={wrapperRef} className="max-w-5xl mx-auto flex flex-wrap gap-4 justify-center">
      {PILLS.map((item, idx) => (
        <Link
          key={item.label}
          href={item.href}
          ref={el => { pillRefs.current[idx] = el; }}
          className="px-8 py-5 rounded-full text-xl md:text-2xl font-medium text-slate-200 transition-[background,border-color,color] duration-300 shadow-lg hover:text-white border-2"
          style={{ background: BASE_BG, borderColor: BASE_BORDER }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            el.style.background = item.hoverBg;
            el.style.borderColor = item.hoverBorder;
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            el.style.background = BASE_BG;
            el.style.borderColor = BASE_BORDER;
          }}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
