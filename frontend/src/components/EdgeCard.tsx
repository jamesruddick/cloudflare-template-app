import { Card, CardTitle, SkeletonText, Stats } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { useApiData } from '@/lib/use-api-data';

const regions = new Intl.DisplayNames(undefined, { type: 'region' });

function countryName(code: string | null): string | null {
  if (!code || code === 'T1') return null;
  try {
    return regions.of(code) ?? code;
  } catch {
    return code;
  }
}

async function loadEdge() {
  const start = performance.now();
  const [edge, hello] = await Promise.all([api.api.edge.$get().then(unwrap), api.api.hello.$get().then(unwrap)]);
  return { ...edge, message: hello.message, rtt: performance.now() - start };
}

export function EdgeCard() {
  const { data, error, loading } = useApiData(loadEdge);
  const city = data?.city;
  const country = countryName(data?.country ?? null);
  const show = (real: string | null | undefined, placeholder: string) =>
    data ? <span className="animate-fade-in">{real ?? '—'}</span> : <SkeletonText>{placeholder}</SkeletonText>;

  return (
    <Card className="flex flex-col" aria-busy={loading}>
      <CardTitle meta="GET /api/edge">Served From the Edge</CardTitle>

      {error ? (
        <p role="alert" className="mt-4 text-sm text-red-700 dark:text-red-400">
          {error}
        </p>
      ) : (
        <>
          <p className="mt-3 text-base font-medium text-balance">{show(data?.message, 'Hello from Cloudflare Workers edge!')}</p>
          <div className="my-auto flex items-center gap-4 py-4 xl:py-2">
            <p className="text-4xl leading-none font-semibold tracking-tighter sm:text-5xl">{show(data?.colo, 'DFW')}</p>
            <span aria-hidden="true" className="h-10 w-px flex-none bg-slate-900/10 dark:bg-white/15" />
            <div className="min-w-0">
              <p className="text-[0.6875rem] font-medium tracking-wide text-slate-500 uppercase dark:text-slate-400">
                {show(data && (data.colo ? 'Cloudflare Data Center' : 'Data Center Unknown'), 'Cloudflare Data Center')}
              </p>
              {(city || country || !data) && (
                <p className="mt-1 flex items-start gap-1.5 text-sm font-medium">
                  <svg className="mt-0.5 size-4 flex-none text-slate-400 dark:text-slate-500" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path
                      fillRule="evenodd"
                      d="m7.539 14.841.003.003.002.002a.755.755 0 0 0 .912 0l.002-.002.003-.003.012-.009a5.57 5.57 0 0 0 .19-.153 15.588 15.588 0 0 0 2.046-2.082c1.101-1.362 2.291-3.342 2.291-5.597A5 5 0 0 0 3 7c0 2.255 1.19 4.235 2.292 5.597a15.591 15.591 0 0 0 2.046 2.082 8.916 8.916 0 0 0 .189.153l.012.01ZM8 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  {data ? (
                    <span className="animate-fade-in">
                      <span className="whitespace-nowrap">
                        {city}
                        {city && country && ','}
                      </span>
                      {city && country && ' '}
                      <span className="whitespace-nowrap">{country}</span>
                    </span>
                  ) : (
                    <SkeletonText>Dallas, United States</SkeletonText>
                  )}
                </p>
              )}
            </div>
          </div>
          <div className="mt-auto pt-1">
            <Stats
              className="gap-y-4 border-t border-slate-900/[0.07] pt-5 dark:border-white/10"
              items={[
                { label: 'Protocol', value: show(data?.httpProtocol, 'HTTP/2') },
                { label: 'TLS', value: show(data?.tlsVersion, 'TLSv1.3') },
                {
                  label: 'Cipher',
                  value: data ? (
                    <span className="animate-fade-in block truncate" title={data.tlsCipher ?? undefined}>
                      {data.tlsCipher?.replace(/^AEAD-/, '').replace(/-SHA\d+$/, '') ?? '—'}
                    </span>
                  ) : (
                    <SkeletonText>AES128-GCM</SkeletonText>
                  ),
                },
                { label: 'Edge RTT', value: show(data && (data.edgeRtt == null ? null : `${data.edgeRtt} ms`), '12 ms') },
                { label: 'Round Trip', value: show(data && `${Math.round(data.rtt)} ms`, '20 ms') },
              ]}
            />
          </div>
        </>
      )}
    </Card>
  );
}
