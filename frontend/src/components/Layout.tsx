import { SITE_NAME } from '@shared/seo';
import { useEffect, useState } from 'react';
import { Link, Outlet, ScrollRestoration } from 'react-router';
import { Logo } from '@/components/Logo';
import { useRouteHead } from '@/lib/use-route-head';

const REPO = 'https://github.com/jamesruddick/cloudflare-template-app';
const [BRAND, ...rest] = SITE_NAME.split(' ');
const PRODUCT = rest.join(' ');
const STACK = ['Hono', 'React', 'Vite', 'Tailwind CSS'];
const ENVIRONMENT = import.meta.env.DEV
  ? { label: 'Development', dot: 'bg-amber-500 ring-amber-500/20' }
  : { label: 'Production', dot: 'bg-emerald-500 ring-emerald-500/20' };

function EnvironmentDot() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="relative flex min-[25rem]:hidden" onPointerLeave={e => e.pointerType === 'mouse' && setOpen(false)}>
      <button
        type="button"
        aria-label={`Environment: ${ENVIRONMENT.label}`}
        aria-expanded={open}
        onClick={() => setOpen(o => !o)}
        onPointerEnter={e => e.pointerType === 'mouse' && setOpen(true)}
        onFocus={e => e.currentTarget.matches(':focus-visible') && setOpen(true)}
        onBlur={() => setOpen(false)}
        className="flex size-8 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-slate-900/[0.04] dark:hover:bg-white/5">
        <span aria-hidden="true" className={`size-2.5 rounded-full ring-4 ${ENVIRONMENT.dot}`} />
      </button>
      {open && (
        <span
          aria-hidden="true"
          className="animate-fade-in absolute top-full right-0 z-10 mt-1.5 flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 shadow-[0_1px_2px_rgb(15_23_42/0.04),0_4px_16px_-4px_rgb(15_23_42/0.12)] ring-1 ring-slate-900/[0.07] dark:bg-slate-900 dark:text-slate-200 dark:shadow-none dark:ring-white/10">
          <span className={`size-1.5 rounded-full ${ENVIRONMENT.dot}`} />
          {ENVIRONMENT.label}
        </span>
      )}
    </div>
  );
}

function EnvironmentBadge() {
  return (
    <span className="hidden min-h-7 items-center gap-2 rounded-full bg-white px-3 text-xs font-medium whitespace-nowrap text-slate-700 shadow-[0_1px_2px_rgb(15_23_42/0.04)] ring-1 ring-slate-900/[0.07] min-[25rem]:inline-flex dark:bg-white/5 dark:text-slate-200 dark:shadow-none dark:ring-white/10">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${ENVIRONMENT.dot}`} />
      {ENVIRONMENT.label}
    </span>
  );
}

function VersionLink() {
  const { commit, dirty } = __BUILD_VERSION__;
  if (!commit) return null;
  return (
    <a
      href={`${REPO}/commit/${commit}`}
      target="_blank"
      rel="noopener"
      title="Running Commit"
      className="inline-flex min-h-6 items-center font-mono text-xs text-slate-500 transition-colors hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100">
      {commit}
      {dirty ? '+' : ''}
    </a>
  );
}

export function Layout() {
  useRouteHead();

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white text-slate-900 dark:from-slate-950 dark:to-slate-900 dark:text-slate-100">
      <a href="#main" className="skip-link">
        Skip to Content
      </a>
      <ScrollRestoration />
      <div className="mx-auto flex min-h-dvh max-w-7xl flex-col px-5 max-xs:px-3 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-8 sm:pb-[max(2.5rem,env(safe-area-inset-bottom))] lg:px-8 xl:pt-4 xl:pb-[max(1rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center justify-between gap-4">
          <Link to="/" className="-m-1 flex items-center gap-3 rounded-lg p-1">
            <Logo className="size-8" />
            <span className="text-sm whitespace-nowrap tracking-[-0.015em] sm:text-[0.9375rem]">
              <span className="font-semibold text-slate-900 dark:text-white">{BRAND}</span>{' '}
              <span className="font-normal text-slate-500 dark:text-slate-400">{PRODUCT}</span>
            </span>
          </Link>
          <EnvironmentDot />
          <EnvironmentBadge />
        </header>

        <main
          id="main"
          tabIndex={-1}
          className="flex-1 pt-8 sm:pt-12 xl:flex xl:flex-col xl:pt-4 xl:before:max-h-10 xl:before:flex-1 xl:before:content-[''] xl:after:flex-[2] xl:after:content-['']">
          <Outlet />
        </main>

        <footer className="mt-12 xl:mt-[clamp(1rem,3vh,2.5rem)] flex flex-wrap items-center justify-between gap-x-6 gap-y-2 max-xs:gap-x-3 border-t border-slate-900/[0.07] pt-6 text-xs text-slate-500 dark:border-white/10 dark:text-slate-400 xl:pt-3">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 max-xs:gap-x-1.5">
            {STACK.map((name, i) => (
              <span key={name} className="flex items-center gap-2 whitespace-nowrap max-xs:gap-1.5">
                {i > 0 && <span aria-hidden="true">·</span>}
                {name}
              </span>
            ))}
          </p>
          <VersionLink />
        </footer>
      </div>
    </div>
  );
}
