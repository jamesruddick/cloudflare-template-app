import { useState } from 'react';

type Props = {
  values: number[];
  slots: number;
  label: string;
  format: (value: number) => string;
};

const dot = (x: number, y: number) => `M${x} ${y}h0.01`;

export function Sparkline({ values, slots, label, format }: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const ceiling = Math.max(...values, 1) * 1.15;
  const x = (i: number) => (slots > 1 ? (i / (slots - 1)) * 100 : 50);
  const y = (v: number) => 100 - (v / ceiling) * 100;
  const active = hover ?? values.length - 1;
  const activeValue = values[active];

  return (
    <div className="flex flex-1 flex-col">
      <p className="min-h-4 text-xs text-slate-500 tabular-nums dark:text-slate-400" aria-hidden="true">
        {activeValue !== undefined && `${hover === null ? 'Latest' : `Ping ${active + 1}`}: ${format(activeValue)}`}
      </p>
      <div
        role="img"
        aria-label={label}
        className="relative mt-2 min-h-14 flex-1 xl:short:min-h-10 touch-pan-y"
        onPointerMove={e => {
          if (values.length === 0) return;
          const box = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - box.left) / box.width) * (slots - 1));
          setHover(Math.min(values.length - 1, Math.max(0, i)));
        }}
        onPointerLeave={() => setHover(null)}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 size-full overflow-visible">
          <line x1="0" x2="100" y1="100" y2="100" vectorEffect="non-scaling-stroke" className="stroke-slate-200 dark:stroke-slate-700" />
          {hover !== null && activeValue !== undefined && (
            <line x1={x(active)} x2={x(active)} y1="0" y2="100" vectorEffect="non-scaling-stroke" className="stroke-slate-300 dark:stroke-slate-600" />
          )}
          <polyline
            points={values.map((v, i) => `${x(i)},${y(v)}`).join(' ')}
            fill="none"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-slate-500 dark:stroke-slate-400"
          />
          {activeValue !== undefined && (
            <>
              <path
                d={dot(x(active), y(activeValue))}
                strokeWidth="14"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-white dark:stroke-slate-900"
              />
              <path
                d={dot(x(active), y(activeValue))}
                strokeWidth="9"
                strokeLinecap="round"
                vectorEffect="non-scaling-stroke"
                className="stroke-indigo-600 dark:stroke-indigo-400"
              />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}
