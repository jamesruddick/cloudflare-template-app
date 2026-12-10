import { ButtonLink } from '@/components/ui';
import { useRouteMeta } from '@/lib/use-route-head';

export function NotFound() {
  const { h1 } = useRouteMeta();
  return (
    <div className="py-6 sm:py-10">
      <p className="font-mono text-sm text-slate-500 dark:text-slate-400">404</p>
      <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance sm:text-5xl">{h1}</h1>
      <p className="mt-4 max-w-xl text-lg text-pretty text-slate-600 dark:text-slate-400">
        The Worker answered this URL with a real 404 status, then the client-side router matched it here.
      </p>
      <ButtonLink to="/" className="mt-8">
        Back Home
      </ButtonLink>
    </div>
  );
}
