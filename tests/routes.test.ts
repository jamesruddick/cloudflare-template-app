import { env } from 'cloudflare:test';
import { resolveRouteMeta } from '@shared/seo';
import { describe, expect, it } from 'vitest';
import { request } from './helpers';

function routePatterns(source: string): string[] {
  const patterns = [...source.matchAll(/path:\s*'([^']+)'/g)].map(m => m[1] as string);
  if (/index:\s*true/.test(source)) patterns.push('/');
  return patterns;
}

const SAMPLES: Record<string, string> = {};

function fillParams(pattern: string): string {
  const path = pattern.replace(/:(\w+)/g, (_, name: string) => SAMPLES[name] ?? '1');
  return path.startsWith('/') ? path : `/${path}`;
}

const PATTERNS = routePatterns(env.TEST_APP_ROUTES);
const ROUTES = PATTERNS.filter(p => p !== '*');

describe('the router and the resolver describe the same site', () => {
  it('finds the routes at all, so a parse that stops matching cannot pass silently', () => {
    expect(ROUTES).toContain('/');
    expect(PATTERNS).toContain('*');
  });

  it('resolves every route the SPA answers', () => {
    for (const pattern of ROUTES) {
      expect([pattern, resolveRouteMeta(fillParams(pattern)).status]).toEqual([pattern, 200]);
    }
  });

  it('serves every one of them as a 200 document, which is what a crawler gets', async () => {
    for (const pattern of ROUTES) {
      const res = await request(fillParams(pattern));
      expect([pattern, res.status]).toEqual([pattern, 200]);
    }
  });
});
