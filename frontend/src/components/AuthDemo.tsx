import { useEffect, useRef, useState } from 'react';
import { Button, Card, CardTitle, CopyButton, Input, Stats } from '@/components/ui';
import { api, failureText, unwrap } from '@/lib/api';

type Claims = { sub?: string; iat?: number; exp?: number };
type Session = { token: string; claims: Claims; message: string; url: string };

function Spinner() {
  return (
    <svg className="size-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

type StepState = 'pending' | 'active' | 'done' | 'failed';
type Progress = { at: number; failed: boolean };

const STEPS = [
  {
    title: 'Send API Key',
    detail: (
      <>
        <code>POST /api/login</code> with an <code>x-api-key</code> header
      </>
    ),
  },
  { title: 'Receive JWT', detail: 'Signed with HS256 and valid for 15 minutes' },
  {
    title: 'Call Protected Route',
    detail: (
      <>
        <code>GET /api/protected</code> with the token as a Bearer header
      </>
    ),
  },
];

const STEP_TEXT: Record<StepState, string> = { pending: 'Not started', active: 'In progress', done: 'Done', failed: 'Failed' };

function stepState(i: number, progress: Progress | null, loading: boolean): StepState {
  if (!progress || i > progress.at) return 'pending';
  if (i < progress.at) return 'done';
  if (progress.failed) return 'failed';
  return loading ? 'active' : 'pending';
}

function StepIcon({ state, n }: { state: StepState; n: number }) {
  const ring = 'flex size-6 flex-none items-center justify-center rounded-full text-xs font-semibold';
  if (state === 'active')
    return (
      <span className={`${ring} text-indigo-600 dark:text-indigo-400`}>
        <Spinner />
      </span>
    );
  if (state === 'done')
    return (
      <span className={`${ring} bg-emerald-600 text-white`}>
        <svg className="size-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
        </svg>
      </span>
    );
  if (state === 'failed')
    return (
      <span className={`${ring} bg-red-600 text-white`}>
        <svg className="size-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={3} stroke="currentColor" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
        </svg>
      </span>
    );
  return <span className={`${ring} bg-white text-slate-500 ring-1 ring-slate-900/15 dark:bg-slate-900 dark:text-slate-400 dark:ring-white/20`}>{n}</span>;
}

function FlowSteps({ progress, loading }: { progress: Progress | null; loading: boolean }) {
  return (
    <div className="mt-5 border-t border-slate-900/[0.07] pt-4 dark:border-white/10">
      <h3 className="text-sm font-medium">How It Works</h3>
      <ol className="mt-3">
        {STEPS.map((step, i) => {
          const state = stepState(i, progress, loading);
          return (
            <li key={step.title} className="relative flex gap-3 pb-4 last:pb-0">
              {i < STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute top-7 bottom-1 left-3 w-px -translate-x-1/2 ${state === 'done' ? 'bg-emerald-600/50' : 'bg-slate-900/10 dark:bg-white/15'}`}
                />
              )}
              <StepIcon state={state} n={i + 1} />
              <div className="min-w-0 pt-0.5">
                <p className="text-sm font-medium">
                  {step.title}
                  <span className="sr-only">: {STEP_TEXT[state]}</span>
                </p>
                <p className="mt-0.5 text-xs text-pretty text-slate-500 dark:text-slate-400">{step.detail}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

const clock = (seconds?: number) => (seconds ? new Date(seconds * 1000).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' }) : '—');

export function AuthDemo() {
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const hadSession = useRef(false);

  useEffect(() => {
    if (session) resultRef.current?.focus();
    else if (hadSession.current) inputRef.current?.focus();
    hadSession.current = session !== null;
  }, [session]);

  async function authenticate() {
    if (loading) return;
    setLoading(true);
    setError(null);
    setSession(null);
    setProgress({ at: 0, failed: false });

    try {
      const { token } = await unwrap(await api.api.login.$post({}, { headers: { 'x-api-key': apiKey } }));
      setProgress({ at: 2, failed: false });
      const { message, payload } = await unwrap(await api.api.protected.$get({}, { headers: { Authorization: `Bearer ${token}` } }));
      setSession({ token, claims: payload as Claims, message, url: new URL('/api/protected', window.location.href).href });
    } catch (err) {
      setProgress(p => p && { ...p, failed: true });
      setError(failureText(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="flex flex-col">
      <CardTitle meta="POST /api/login">Protected API Demo</CardTitle>
      <p className="mt-3 max-w-prose text-sm text-pretty text-slate-600 dark:text-slate-400">
        Trade an API key for a short-lived JWT, then use it on a protected route. Use the value from your <code>.dev.vars</code> file locally.
      </p>

      {session ? (
        <div className="mt-4 flex flex-1 flex-col">
          <div
            ref={resultRef}
            tabIndex={-1}
            className="flex items-center gap-3 rounded-lg bg-emerald-50 py-1.5 pr-1.5 pl-3 ring-1 ring-emerald-200 dark:bg-emerald-950/40 dark:ring-emerald-900/60">
            <p aria-live="polite" className="flex min-w-0 flex-1 items-center gap-2 text-sm text-emerald-800 dark:text-emerald-300">
              <svg className="size-4 flex-none" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" />
              </svg>
              {session.message}
            </p>
            <Button
              variant="secondary"
              size="sm"
              className="shrink-0"
              onClick={() => {
                setSession(null);
                setProgress(null);
              }}>
              Sign Out
            </Button>
          </div>
          <Stats
            className="mt-4"
            items={[
              { label: 'Subject', value: session.claims.sub ?? '—' },
              { label: 'Issued', value: clock(session.claims.iat) },
              { label: 'Expires', value: clock(session.claims.exp) },
            ]}
          />
          <div className="mt-4 flex min-h-6 items-center justify-between gap-2">
            <p className="text-[0.6875rem] font-medium tracking-wide whitespace-nowrap text-slate-500 uppercase dark:text-slate-400">Bearer Token</p>
            <div className="-mr-2 flex">
              <CopyButton text={session.token}>Copy Token</CopyButton>
              <CopyButton text={`curl -H "Authorization: Bearer ${session.token}" ${session.url}`}>Copy as curl</CopyButton>
            </div>
          </div>
          <p className="mt-1 rounded-lg bg-slate-900/[0.04] px-3 py-2 font-mono text-xs text-slate-700 dark:bg-white/5 dark:text-slate-300">
            <span className="line-clamp-2 break-all xl:short:line-clamp-1">
              {session.token.split('.').map((part, i) => (
                <span key={part} className={['text-indigo-700 dark:text-indigo-300', '', 'text-slate-500 dark:text-slate-400'][i]}>
                  {i > 0 && '.'}
                  {part}
                </span>
              ))}
            </span>
          </p>
          <FlowSteps progress={{ at: STEPS.length, failed: false }} loading={false} />
        </div>
      ) : (
        <>
          <form
            className="mt-4 flex flex-col gap-3 @xs:flex-row"
            onSubmit={e => {
              e.preventDefault();
              authenticate();
            }}>
            <label htmlFor="api-key" className="sr-only">
              API Key
            </label>
            <Input
              id="api-key"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'api-key-error' : undefined}
              name="apiKey"
              type="password"
              autoComplete="off"
              value={apiKey}
              onChange={e => setApiKey(e.target.value)}
              placeholder="API Key"
            />
            <Button type="submit" disabled={!apiKey} aria-disabled={loading} className="shrink-0">
              {loading && <Spinner />}
              {loading ? 'Authenticating…' : 'Authenticate'}
            </Button>
          </form>
          <div aria-live="polite">
            {error && (
              <p
                id="api-key-error"
                className="mt-4 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-800 ring-1 ring-red-200 dark:bg-red-950/40 dark:text-red-300 dark:ring-red-900/60">
                {error}
              </p>
            )}
          </div>
          <FlowSteps progress={progress} loading={loading} />
        </>
      )}
    </Card>
  );
}
