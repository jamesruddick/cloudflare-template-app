import { Hono } from 'hono';
import { renderDocument } from '../document';
import { notFound, plainNotFound } from '../http/response';
import type { AppContext, AppEnv } from '../types/env';

function isFileRequest(path: string): boolean {
  return path.startsWith('/@') || path.slice(path.lastIndexOf('/')).includes('.');
}

async function serveAsset(c: AppContext): Promise<Response> {
  const asset = await c.env.ASSETS.fetch(c.req.raw);
  if (asset.status === 304) return new Response(null, { status: 304, headers: new Headers(asset.headers) });
  const type = asset.headers.get('Content-Type') ?? '';
  if (type === '' || type.includes('text/html')) return plainNotFound(c);
  return new Response(asset.body, asset);
}

export const shellRoutes = new Hono<AppEnv>().get('*', async c => {
  const path = c.req.path;
  if (path.startsWith('/api/')) return notFound(c);
  return isFileRequest(path) ? serveAsset(c) : renderDocument(c.env.ASSETS, c.req.raw, new URL(c.req.url));
});
