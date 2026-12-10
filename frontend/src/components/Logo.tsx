export function Logo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" className={`rounded-lg shadow-[0_1px_2px_rgb(15_23_42/0.2)] ${className}`}>
      <rect width="32" height="32" rx="8" className="fill-indigo-600" />
      <path d="M10.5 23h12a5 5 0 0 0 .9-9.92 7 7 0 0 0-13.3-1.2A5.6 5.6 0 0 0 10.5 23Z" className="fill-white" />
      <path d="M17.6 12.5 13.2 18.6h3.1l-1 4.4 4.6-6.5h-3.2l.9-4Z" className="fill-indigo-600" />
    </svg>
  );
}
