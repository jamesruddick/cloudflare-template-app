import type { ReactNode } from 'react';

const tone = 'animate-pulse rounded bg-slate-200 dark:bg-slate-700/70';

export function Skeleton({ className = '' }: { className?: string }) {
  return <span aria-hidden="true" className={`block ${tone} ${className}`} />;
}

export function SkeletonText({ children }: { children: ReactNode }) {
  return (
    <span aria-hidden="true" className={`${tone} box-decoration-clone text-transparent select-none`}>
      {children}
    </span>
  );
}
