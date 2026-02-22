'use client';

import Link from 'next/link';
import { CSSProperties, useEffect, useRef } from 'react';
import { gsap } from 'gsap';

const PILLS = [
  {
    label: '100% Anonymous',
    desc: 'Your real name never leaves our servers. Every listing and message uses your generated campus alias.',
    href: '/listings', hoverBg: '#1d4ed8', hoverBorder: '#3b82f6', rot: -5,
  },
  {
    label: 'VIT Verified',
    desc: 'Only @vitstudent.ac.in emails can sign up — keeping the community exclusive to VIT students.',
    href: '/listings', hoverBg: '#15803d', hoverBorder: '#22c55e', rot: 3,
  },
  {
    label: 'Bed Tracking',
    desc: 'See exactly how many beds are available and occupied in any room before you reach out.',
    href: '/listings', hoverBg: '#7e22ce', hoverBorder: '#a855f7', rot: -4,
  },
  {
    label: 'Anonymous Chat',
    desc: 'Message potential roommates without revealing your identity until you\'re comfortable.',
    href: '/chat', hoverBg: '#0e7490', hoverBorder: '#22d3ee', rot: 6,
  },
  {
    label: 'Private by Design',
    desc: 'No photos, no phone numbers, no financial details — privacy is baked in, not bolted on.',
    href: '/listings', hoverBg: '#92400e', hoverBorder: '#f97316', rot: -7,
  },
  {
    label: 'Safe Community',
    desc: 'Built-in reporting and blocking tools keep the platform safe and respectful for everyone.',
    href: '/listings', hoverBg: '#9f1239', hoverBorder: '#f43f5e', rot: 4,
  },
];

const BASE_BG     = '#0f172a';
const BASE_BORDER = '#334155';

export default function FeaturePills() {
  const pillRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pills = pillRefs.current.filter(Boolean) as HTMLAnchorElement[];
    if (!pills.length) return;

    pills.forEach((pill, i) => {
      gsap.set(pill, { scale: 0, rotation: PILLS[i].rot, transformOrigin: '50% 50%', autoAlpha: 0 });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          pills.forEach((pill, i) => {
            gsap.to(pill, {
              scale: 1,
              autoAlpha: 1,
              rotation: PILLS[i].rot,
              duration: 0.55,
              delay: i * 0.1 + gsap.utils.random(-0.03, 0.03),
              ease: 'back.out(1.5)',
            });
          });
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    if (wrapperRef.current) observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="grid grid-cols-3 gap-x-8 gap-y-16 w-full px-4"
    >
      {PILLS.map((item, idx) => (
        <div key={item.label} className="flex flex-col items-center gap-4">
          <Link
            href={item.href}
            ref={el => { pillRefs.current[idx] = el; }}
            className="w-full flex items-center justify-center rounded-[2.5rem] border-2 text-slate-200 hover:text-white font-semibold transition-[background,border-color,color] duration-300 shadow-xl text-2xl md:text-3xl lg:text-4xl py-12 px-6 text-center leading-tight"
            style={{
              background: BASE_BG,
              borderColor: BASE_BORDER,
              willChange: 'transform',
            } as CSSProperties}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLAnchorElement;
              el.style.background = item.hoverBg;
              el.style.borderColor = item.hoverBorder;
              gsap.to(el, { scale: 1.06, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLAnchorElement;
              el.style.background = BASE_BG;
              el.style.borderColor = BASE_BORDER;
              gsap.to(el, { scale: 1, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
            }}
          >
            {item.label}
          </Link>
          <p className="text-slate-400 text-sm md:text-base text-center leading-relaxed px-2 max-w-xs">
            {item.desc}
          </p>
        </div>
      ))}
    </div>
  );
}


const BASE_BG     = '#0f172a';
const BASE_BORDER = '#334155';

export default function FeaturePills() {
  const pillRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const pills = pillRefs.current.filter(Boolean) as HTMLAnchorElement[];
    if (!pills.length) return;

    pills.forEach((pill, i) => {
      gsap.set(pill, { scale: 0, rotation: PILLS[i].rot, transformOrigin: '50% 50%', autoAlpha: 0 });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          pills.forEach((pill, i) => {
            gsap.to(pill, {
              scale: 1,
              autoAlpha: 1,
              rotation: PILLS[i].rot,
              duration: 0.55,
              delay: i * 0.1 + gsap.utils.random(-0.03, 0.03),
              ease: 'back.out(1.5)',
            });
          });
          observer.disconnect();
        }
      },
      { threshold: 0.15 }
    );

    if (wrapperRef.current) observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="grid grid-cols-3 gap-x-6 gap-y-8 w-full px-4"
    >
      {PILLS.map((item, idx) => (
        <Link
          key={item.label}
          href={item.href}
          ref={el => { pillRefs.current[idx] = el; }}
          className="flex items-center justify-center rounded-[2.5rem] border-2 text-slate-200 hover:text-white font-semibold transition-[background,border-color,color] duration-300 shadow-xl text-2xl md:text-3xl lg:text-4xl py-10 px-6 text-center leading-tight"
          style={{
            background: BASE_BG,
            borderColor: BASE_BORDER,
            willChange: 'transform',
          } as CSSProperties}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            el.style.background = item.hoverBg;
            el.style.borderColor = item.hoverBorder;
            gsap.to(el, { scale: 1.06, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            el.style.background = BASE_BG;
            el.style.borderColor = BASE_BORDER;
            gsap.to(el, { scale: 1, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
          }}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
