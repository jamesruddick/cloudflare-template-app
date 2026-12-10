import type { ReactNode } from 'react';

const COLUMNS: Record<number, string> = {
  2: 'grid-cols-2',
  3: 'grid-cols-3',
  4: 'grid-cols-2 @md:grid-cols-4',
  5: 'grid-cols-2 @md:grid-cols-3 @2xl:grid-cols-5',
};
const columnsFor = (count: number) => COLUMNS[count] ?? 'grid-cols-2 @md:grid-cols-3';

export function Stats({ items, className = '' }: { items: { label: string; value: ReactNode }[]; className?: string }) {
  return (
    <dl className={`grid ${columnsFor(items.length)} gap-3 text-sm @sm:gap-6 ${className}`}>
      {items.map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-[0.6875rem] font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">{label}</dt>
          <dd className="mt-0.5 font-medium [overflow-wrap:anywhere] tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
