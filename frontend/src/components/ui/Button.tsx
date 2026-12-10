import type { ComponentProps } from 'react';
import { Link } from 'react-router';

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[background-color,box-shadow,transform] duration-150 ease-out cursor-pointer active:translate-y-px disabled:pointer-events-none aria-disabled:cursor-progress aria-disabled:opacity-50';

const variants = {
  primary:
    'bg-indigo-600 text-white shadow-[0_1px_2px_rgb(15_23_42/0.12),inset_0_1px_0_rgb(255_255_255/0.12)] hover:bg-indigo-700 disabled:bg-slate-900/[0.06] disabled:text-slate-500 disabled:shadow-none dark:disabled:bg-white/[0.06] dark:disabled:text-slate-400',
  secondary:
    'bg-white text-slate-700 shadow-sm ring-1 ring-slate-900/10 hover:bg-slate-50 dark:bg-slate-900 dark:text-slate-200 dark:ring-white/15 dark:hover:bg-slate-800 disabled:opacity-50',
  ghost: 'text-slate-600 hover:bg-slate-900/[0.05] hover:text-slate-900 dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-slate-100',
  danger: 'bg-red-500/5 text-red-700 ring-1 ring-red-500/30 hover:bg-red-500/15 dark:text-red-400 disabled:opacity-50',
} as const;

const sizes = {
  md: 'min-h-11 px-4 text-base sm:pointer-fine:min-h-10 sm:pointer-fine:text-sm',
  sm: 'min-h-8 px-3 text-sm sm:text-xs',
  xs: 'min-h-6 px-2 text-xs',
} as const;

export type ButtonVariant = keyof typeof variants;
export type ButtonSize = keyof typeof sizes;

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ComponentProps<'button'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <button type="button" className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return <Link className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props} />;
}
