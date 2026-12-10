import { AuthDemo } from '@/components/AuthDemo';
import { EdgeCard } from '@/components/EdgeCard';
import { Guestbook } from '@/components/Guestbook';
import { HealthCard } from '@/components/HealthCard';

export function Home() {
  return (
    <>
      <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">Hono + React, Running at the Edge</h1>
      <p className="mt-2 max-w-2xl text-sm xl:max-w-none text-pretty text-slate-600 sm:text-base dark:text-slate-400">
        A unified full-stack starter on Cloudflare Workers, with a type-safe RPC bridge between this page and the API below.
      </p>

      <div className="mt-6 grid gap-3 sm:mt-8 sm:gap-4 md:grid-cols-2 lg:grid-cols-3 xl:mt-[clamp(1rem,4vh,2.5rem)] xl:short:mt-4 xl:grid-cols-12 xl:gap-3">
        <div className="grid md:col-span-2 xl:col-span-8">
          <EdgeCard />
        </div>
        <div className="grid xl:col-span-4">
          <HealthCard />
        </div>
        <div className="grid xl:col-span-5">
          <AuthDemo />
        </div>
        <div className="grid md:col-span-2 xl:col-span-7">
          <Guestbook />
        </div>
      </div>
    </>
  );
}
