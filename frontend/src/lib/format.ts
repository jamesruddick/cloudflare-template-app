type Unit = 'second' | 'minute' | 'hour' | 'day' | 'week' | 'month' | 'year';

const STEPS: [Unit, number][] = [
  ['second', 60],
  ['minute', 60],
  ['hour', 24],
  ['day', 7],
  ['week', 4.35],
  ['month', 12],
  ['year', Number.POSITIVE_INFINITY],
];

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });
const relativeNarrow = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto', style: 'narrow' });
const compact = new Map<Unit, Intl.NumberFormat>();

function measure(iso: string, now: number) {
  const age = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  let size = 1;
  for (const [unit, steps] of STEPS) {
    const value = Math.round(age / size);
    if (value < steps) return { age, size, unit, value };
    size *= steps;
  }
  return { age, size, unit: 'year' as Unit, value: 0 };
}

export function nextChangeIn(iso: string, now = Date.now()): number {
  const ahead = new Date(iso).getTime() - now;
  if (ahead > 0) return ahead + 500;
  const { age, size, value } = measure(iso, now);
  return ((value + 0.5) * size - age) * 1000;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const { unit, value } = measure(iso, now);
  return relative.format(-value, unit);
}

export function timeAgoShort(iso: string, now = Date.now()): string {
  const { unit, value } = measure(iso, now);
  if (unit === 'second') return relativeNarrow.format(0, 'second');
  let format = compact.get(unit);
  if (!format) {
    format = new Intl.NumberFormat(undefined, { style: 'unit', unit, unitDisplay: unit === 'month' ? 'short' : 'narrow' });
    compact.set(unit, format);
  }
  return format.format(value);
}
