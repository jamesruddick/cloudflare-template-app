import type { ComponentProps, ReactNode } from 'react';

const base =
  '@container rounded-2xl bg-white p-4 max-xs:p-3 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_4px_16px_-4px_rgb(15_23_42/0.06)] ring-1 ring-slate-900/[0.07] sm:p-5 dark:bg-slate-900/70 dark:shadow-none dark:ring-white/10';

export function Card({ className = '', ...props }: ComponentProps<'div'>) {
  return <div className={`${base} ${className}`} {...props} />;
}

const METHOD_TONES: Record<string, string> = {
  GET: 'text-emerald-700 dark:text-emerald-400',
  POST: 'text-indigo-700 dark:text-indigo-300',
};

function Endpoint({ meta }: { meta: ReactNode }) {
  const match = typeof meta === 'string' ? /^([A-Z]+) (.+)$/.exec(meta) : null;
  const tone = match?.[1] ? METHOD_TONES[match[1]] : undefined;
  return (
    <span className="shrink-0 rounded-md bg-slate-900/[0.04] whitespace-nowrap px-1.5 py-0.5 font-mono text-[0.6875rem] text-slate-600 ring-1 ring-slate-900/[0.06] ring-inset dark:bg-white/5 dark:text-slate-400 dark:ring-white/10">
      {match && tone ? (
        <>
          <span className={`font-semibold ${tone}`}>{match[1]}</span> {match[2]}
        </>
      ) : (
        meta
      )}
    </span>
  );
}

export function CardTitle({ children, meta, icon }: { children: ReactNode; meta?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 max-xs:gap-2">
      <h2 className="flex min-w-0 items-center gap-2 pt-px text-sm font-semibold text-balance text-slate-900 dark:text-slate-100">
        {icon}
        {children}
      </h2>
      {meta && <Endpoint meta={meta} />}
    </div>
  );
}
