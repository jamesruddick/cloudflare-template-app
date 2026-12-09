import { bodyLimit } from 'hono/body-limit';
import { createMiddleware } from 'hono/factory';
import { apiError } from '../http/response';
import type { AppEnv } from '../types/env';

const REQUEST_BODY_MAX_BYTES = 64 * 1024;

export const requestBodyLimit = bodyLimit({
  maxSize: REQUEST_BODY_MAX_BYTES,
  onError: c => apiError(c, 413, 'payload_too_large', `Request body may be at most ${REQUEST_BODY_MAX_BYTES} bytes.`),
});

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

export const sameOriginGuard = createMiddleware<AppEnv>(async (c, next) => {
  if (!MUTATING_METHODS.has(c.req.method)) return next();

  const forbidden = () => apiError(c, 403, 'cross_origin', 'Cross-origin requests are not accepted.');
  const origin = c.req.header('Origin');
  const expected = new URL(c.req.url).origin;
  const site = c.req.header('Sec-Fetch-Site');

  if (site !== undefined && site !== 'same-origin' && site !== 'none') return forbidden();
  if (origin !== undefined && origin !== expected) return forbidden();
  return next();
});
