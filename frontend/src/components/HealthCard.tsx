import { useEffect, useState } from 'react';
import { Card, CardTitle, Skeleton, SkeletonText, Sparkline, Stats } from '@/components/ui';
import { type ApiData, api, failureText, unwrap } from '@/lib/api';

type Health = ApiData<typeof api.api.health.$get>;

const SAMPLES = 12;

const formatMs = (ms: number) => `${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`;

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? (sorted[mid] ?? 0) : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

async function ping(): Promise<{ health: Health; ms: number }> {
  const start = performance.now();
  const health = await unwrap(await api.api.health.$get());
  return { health, ms: performance.now() - start };
}

const STATUS_TEXT: Record<Health['status'], string> = { ok: 'Operational' };

function LiveDot({ ok }: { ok: boolean }) {
  return <span aria-hidden="true" className={`size-2 flex-none rounded-full ${ok ? 'bg-emerald-500 ring-4 ring-emerald-500/15' : 'bg-slate-400'}`} />;
}

export function HealthCard() {
  const [health, setHealth] = useState<Health | null>(null);
  const [samples, setSamples] = useState<number[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    (async () => {
      const times: number[] = [];
      try {
        for (let i = 0; i < SAMPLES && live; i++) {
          const result = await ping();
          if (i === 0 && live) setHealth(result.health);
          times.push(result.ms);
        }
        if (live) setSamples(times);
      } catch (err) {
        if (live) setError(failureText(err));
      }
    })();
    return () => {
      live = false;
    };
  }, []);

  const stats = samples ? { min: Math.min(...samples), median: median(samples), max: Math.max(...samples) } : null;
  const stat = (value: number | undefined) =>
    value !== undefined ? <span className="animate-fade-in">{formatMs(value)}</span> : error ? '—' : <SkeletonText>0.0 ms</SkeletonText>;

  return (
    <Card className="flex flex-col" aria-busy={!samples && !error}>
      <CardTitle icon={<LiveDot ok={!!health && !error} />} meta="GET /api/health">
        API Health
      </CardTitle>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : (
        <div className="mt-3 flex min-h-8 items-center justify-between gap-3">
          {health ? (
            <>
              <p className="animate-fade-in text-2xl font-semibold tracking-tight">{STATUS_TEXT[health.status]}</p>
              <p className="animate-fade-in text-xs text-slate-500 tabular-nums dark:text-slate-400">
                Schema v{health.schema ?? '?'} ·{' '}
                {new Date(health.timestamp).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </p>
            </>
          ) : (
            <>
              <p className="text-2xl font-semibold tracking-tight">
                <SkeletonText>Operational</SkeletonText>
              </p>
              <Skeleton className="h-3 w-28" />
            </>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-1 flex-col">
        {samples && stats ? (
          <div className="animate-draw flex flex-1 flex-col">
            <Sparkline
              values={samples}
              slots={SAMPLES}
              format={formatMs}
              label={`Round-trip times over ${samples.length} pings: fastest ${formatMs(stats.min)}, median ${formatMs(stats.median)}, slowest ${formatMs(stats.max)}`}
            />
          </div>
        ) : (
          !error && (
            <div className="flex flex-1 flex-col">
              <Skeleton className="my-0.5 h-3 w-20" />
              <Skeleton className="mt-2 min-h-14 flex-1 xl:short:min-h-10" />
            </div>
          )
        )}
      </div>

      <Stats
        className="mt-4"
        items={[
          { label: 'Fastest', value: stat(stats?.min) },
          { label: 'Median', value: stat(stats?.median) },
          { label: 'Slowest', value: stat(stats?.max) },
        ]}
      />
    </Card>
  );
}
