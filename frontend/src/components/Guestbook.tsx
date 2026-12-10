import { MESSAGE_LIMITS } from '@shared/messages';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Card, CardTitle, Input, Skeleton, SkeletonText } from '@/components/ui';
import { type ApiData, api, failureText, unwrap } from '@/lib/api';
import { nextChangeIn, timeAgo, timeAgoShort } from '@/lib/format';
import { useApiData } from '@/lib/use-api-data';

type Message = ApiData<typeof api.api.messages.$get>['messages'][number];

const { body: BODY_MAX, kept: KEPT } = MESSAGE_LIMITS;

const loadMessages = async () => unwrap(await api.api.messages.$get());

const AVATAR_TONES = [
  'bg-amber-100 text-amber-900 dark:bg-amber-400/20 dark:text-amber-200',
  'bg-emerald-100 text-emerald-900 dark:bg-emerald-400/20 dark:text-emerald-200',
  'bg-rose-100 text-rose-900 dark:bg-rose-400/20 dark:text-rose-200',
  'bg-blue-100 text-blue-900 dark:bg-blue-400/20 dark:text-blue-200',
  'bg-lime-100 text-lime-900 dark:bg-lime-400/20 dark:text-lime-200',
  'bg-orange-100 text-orange-900 dark:bg-orange-400/20 dark:text-orange-200',
  'bg-teal-100 text-teal-900 dark:bg-teal-400/20 dark:text-teal-200',
  'bg-stone-200 text-stone-800 dark:bg-stone-400/20 dark:text-stone-200',
];
const POLL_MS = 5000;
const MAX_CLOCK_WAIT_MS = 3_600_000;

function Avatar({ name }: { name: string }) {
  const code = name.slice(name.lastIndexOf(' ') + 1);
  const tone = AVATAR_TONES[[...name].reduce((sum, ch) => (sum * 31 + ch.charCodeAt(0)) % 1_000_003, 7) % AVATAR_TONES.length];
  return (
    <span
      aria-hidden="true"
      className={`flex size-9 flex-none flex-col items-center justify-center rounded-full font-mono text-[0.625rem] leading-[1.1] font-semibold tracking-tight ${tone}`}>
      <span>{code.slice(0, 3)}</span>
      <span>{code.slice(3, 6)}</span>
    </span>
  );
}

function Author({ name }: { name: string }) {
  const split = name.lastIndexOf(' ');
  if (split < 0) return <span className="min-w-0 truncate font-medium">{name}</span>;
  return (
    <span className="min-w-0 truncate">
      <span className="font-medium text-slate-900 dark:text-slate-100">{name.slice(0, split)}</span>{' '}
      <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{name.slice(split + 1)}</span>
    </span>
  );
}

function EmptyState() {
  return (
    <div className="animate-fade-in m-auto flex flex-col items-center py-4 text-center">
      <span className="flex size-9 items-center justify-center rounded-full bg-slate-900/[0.04] text-slate-500 dark:bg-white/5 dark:text-slate-400">
        <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" aria-hidden="true">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8.625 9.75a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375m-13.5 3.01c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.184-4.183a1.14 1.14 0 0 1 .778-.332 48.294 48.294 0 0 0 5.83-.498c1.585-.233 2.708-1.626 2.708-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z"
          />
        </svg>
      </span>
      <p className="mt-2 text-sm font-medium">No Messages Yet</p>
      <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">Be the first to sign the guestbook.</p>
    </div>
  );
}

const ROW = 'group flex gap-3 pt-3 first:pt-1';
const ROW_BODY = 'min-w-0 flex-1 border-b border-slate-900/[0.07] pb-3 group-last:border-b-0 group-last:pb-0 dark:border-white/10';

function useClock(messages: Message[]): number {
  const [now, setNow] = useState(Date.now);

  useEffect(() => {
    if (messages.length === 0) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') setNow(Date.now());
    };
    const wait = Math.min(MAX_CLOCK_WAIT_MS, ...messages.map(m => nextChangeIn(m.createdAt, now)));
    const timer = setTimeout(refresh, wait + 20);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [messages, now]);

  return now;
}

function MessageList({ messages, you }: { messages: Message[]; you: string }) {
  const now = useClock(messages);
  if (messages.length === 0) return <EmptyState />;
  return (
    <ol
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable region must be reachable by keyboard
      tabIndex={0}
      aria-label="Messages"
      className="-mx-2 px-2 md:max-h-96 md:overflow-y-auto md:pb-4 md:[mask-image:linear-gradient(to_bottom,black_calc(100%-1rem),transparent)] lg:absolute lg:inset-0 lg:max-h-none">
      {messages.map(m => (
        <li key={m.id} className={`animate-fade-in ${ROW}`}>
          <Avatar name={m.name} />
          <div className={ROW_BODY}>
            <p className="flex items-baseline gap-x-1.5 text-sm whitespace-nowrap">
              <Author name={m.name} />
              {m.name === you && (
                <span className="shrink-0 rounded-full bg-indigo-50 px-1.5 py-px text-[0.6875rem] font-medium text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                  You
                </span>
              )}
              <span aria-hidden="true" className="shrink-0 text-slate-300 dark:text-slate-600">
                ·
              </span>
              <time
                dateTime={m.createdAt}
                title={new Date(m.createdAt).toLocaleString()}
                className="shrink-0 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                <span aria-hidden="true" className="@[18.5rem]:hidden">
                  {timeAgoShort(m.createdAt, now)}
                </span>
                <span className="@max-[18.5rem]:sr-only">{timeAgo(m.createdAt, now)}</span>
              </time>
            </p>
            <p className="mt-0.5 text-sm/6 text-pretty break-words text-slate-700 dark:text-slate-300">{m.body}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

function mergeMessages(incoming: Message[], current: Message[]): Message[] {
  const byId = new Map([...current, ...incoming].map(m => [m.id, m]));
  return [...byId.values()].sort((a, b) => b.id - a.id).slice(0, KEPT);
}

function useLiveMessages(messages: Message[] | undefined, enabled: boolean, onFresh: (next: Message[], count: number) => void) {
  const current = useRef(messages);
  const started = useRef(false);
  useEffect(() => {
    current.current = messages;
  }, [messages]);
  const ready = messages !== undefined;

  useEffect(() => {
    if (!ready || !enabled) return;
    let live = true;
    let busy = false;
    const poll = async () => {
      if (busy || document.visibilityState !== 'visible') return;
      busy = true;
      try {
        const next = (await loadMessages()).messages;
        const known = new Set(current.current?.map(m => m.id));
        const fresh = next.filter(m => !known.has(m.id)).length;
        if (live && fresh > 0) onFresh(next, fresh);
      } catch {
        // The next poll retries.
      } finally {
        busy = false;
      }
    };
    if (started.current) poll();
    started.current = true;
    const pollTimer = setInterval(poll, POLL_MS);
    document.addEventListener('visibilitychange', poll);
    return () => {
      live = false;
      clearInterval(pollTimer);
      document.removeEventListener('visibilitychange', poll);
    };
  }, [ready, enabled, onFresh]);
}

function LiveToggle({ live, onChange }: { live: boolean; onChange: (live: boolean) => void }) {
  return (
    <button
      type="button"
      aria-pressed={live}
      onClick={() => onChange(!live)}
      className="inline-flex min-h-6 cursor-pointer items-center gap-1.5 rounded-full px-2 text-xs font-medium text-slate-600 ring-1 ring-slate-900/10 transition-colors hover:bg-slate-900/[0.04] dark:text-slate-300 dark:ring-white/15 dark:hover:bg-white/5">
      <span aria-hidden="true" className={`size-1.5 rounded-full ${live ? 'bg-emerald-500' : 'bg-slate-400'}`} />
      {live ? 'Live' : 'Paused'}
      <span className="sr-only"> updates</span>
    </button>
  );
}

export function Guestbook() {
  const { data, error: loadError, loading, update } = useApiData(loadMessages);
  const [live, setLive] = useState(true);
  const [status, setStatus] = useState('');
  const onFresh = useCallback(
    (next: Message[], count: number) => {
      update(d => ({ ...d, messages: mergeMessages(next, d.messages) }));
      setStatus(count === 1 ? '1 new message' : `${count} new messages`);
    },
    [update],
  );
  useLiveMessages(data?.messages, live, onFresh);
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const bodyRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const left = BODY_MAX - body.length;

  async function post() {
    if (posting) return;
    setPosting(true);
    setError(null);
    try {
      const { message } = await unwrap(await api.api.messages.$post({ json: { body } }));
      update(d => ({ ...d, messages: mergeMessages([message], d.messages) }));
      setStatus('Message posted');
      setBody('');
      bodyRef.current?.focus();
    } catch (err) {
      setError(failureText(err));
    } finally {
      setPosting(false);
    }
  }

  return (
    <Card className="flex flex-col">
      <CardTitle meta="D1 · /api/messages">Guestbook</CardTitle>
      <p className="mt-3 max-w-prose text-sm text-pretty text-slate-600 dark:text-slate-400">
        Stored in D1 and shown live to everyone on this page. Only the latest {KEPT} are kept.
      </p>

      <form
        className="mt-4 grid gap-3 @xs:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={e => {
          e.preventDefault();
          post();
        }}>
        <label htmlFor="gb-body" className="sr-only">
          Message
        </label>
        <div className="relative">
          <Input
            ref={bodyRef}
            className="pr-16"
            id="gb-body"
            name="body"
            autoComplete="off"
            maxLength={BODY_MAX}
            required
            value={body}
            onChange={e => setBody(e.target.value)}
            placeholder="Say Hello"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? 'gb-count gb-error' : 'gb-count'}
          />
          <span
            id="gb-count"
            className={`pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs tabular-nums ${left < 20 ? 'text-amber-700 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}>
            {body.length}/{BODY_MAX}
            <span className="sr-only"> characters</span>
          </span>
        </div>
        <Button type="submit" disabled={!body.trim()} aria-disabled={posting}>
          {posting ? 'Posting…' : 'Post'}
        </Button>
      </form>
      <div aria-live="polite">
        {error && (
          <p id="gb-error" className="mt-2 text-xs text-red-700 dark:text-red-400">
            {error}
          </p>
        )}
      </div>

      <p aria-live="polite" className="sr-only">
        {status}
      </p>
      <div className="mt-5 flex flex-1 flex-col border-t border-slate-900/[0.07] pt-4 dark:border-white/10">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium">Recent Messages</h3>
          <LiveToggle live={live} onChange={setLive} />
        </div>
        <div className="relative mt-2 flex min-h-40 flex-1 flex-col lg:min-h-48 xl:min-h-24" aria-busy={loading}>
          {loading && (
            <div>
              {[0, 1, 2].map(i => (
                <div key={i} className={ROW}>
                  <Skeleton className="size-9 rounded-full" />
                  <div className={`${ROW_BODY} text-sm`}>
                    <p>
                      <SkeletonText>Guest 000000 · 2 min ago</SkeletonText>
                    </p>
                    <p className="mt-0.5 text-sm/6">
                      <SkeletonText>Loading the latest messages</SkeletonText>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
          {loadError && (
            <p role="alert" className="py-4 text-sm text-red-700 dark:text-red-400">
              {loadError}
            </p>
          )}
          {data && <MessageList messages={data.messages} you={data.you} />}
        </div>
      </div>
    </Card>
  );
}
