import { isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '@/components/ui';
import { NotFound } from '@/pages/NotFound';

export function CrashPage({ standalone = false }: { standalone?: boolean }) {
  const content = (
    <div className="py-6 sm:py-10">
      <p className="font-mono text-sm text-slate-500 dark:text-slate-400">500</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">Something Went Wrong</h1>
      <p className="mt-4 max-w-xl text-lg text-pretty text-slate-600 dark:text-slate-400">This page hit an unexpected error. Reloading usually clears it.</p>
      <Button className="mt-8" onClick={() => window.location.reload()}>
        Reload
      </Button>
    </div>
  );
  if (!standalone) return content;
  return (
    <main id="main" tabIndex={-1} className="mx-auto min-h-dvh max-w-7xl px-5 py-6 sm:px-6 sm:py-16 lg:px-8">
      {content}
    </main>
  );
}

export function RouteCrashPage({ standalone = false }: { standalone?: boolean }) {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  console.error('Route error:', error);
  return <CrashPage standalone={standalone} />;
}
