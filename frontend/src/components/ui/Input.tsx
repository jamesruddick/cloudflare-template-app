import type { ComponentProps } from 'react';

const base =
  'min-h-11 w-full rounded-lg bg-white px-3 text-base text-slate-900 shadow-sm ring-1 ring-slate-900/50 placeholder:text-slate-500 sm:pointer-fine:min-h-10 sm:pointer-fine:text-sm dark:bg-slate-950 dark:text-slate-100 dark:ring-white/40 dark:placeholder:text-slate-400';

export function Input({ className = '', ...props }: ComponentProps<'input'>) {
  return <input className={`${base} ${className}`} {...props} />;
}
