'use client';

import CountUp from '@/components/CountUp';

export default function ListingsCount({ count }: { count: number }) {
  return (
    <p className="text-slate-400 mt-1">
      <CountUp from={0} to={count} duration={1.2} className="tabular-nums" />
      {' '}listing(s) available
    </p>
  );
}
