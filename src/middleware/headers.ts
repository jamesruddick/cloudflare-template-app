import { createMiddleware } from 'hono/factory';
import { secureHeaders } from 'hono/secure-headers';
import type { AppEnv } from '../types/env';

export const securityHeaders = secureHeaders({
  contentSecurityPolicy: undefined,
  strictTransportSecurity: false,
  xFrameOptions: 'DENY',
  xContentTypeOptions: 'nosniff',
  referrerPolicy: 'strict-origin-when-cross-origin',
  crossOriginOpenerPolicy: 'same-origin',
  crossOriginResourcePolicy: 'same-origin',
  permissionsPolicy: {
    camera: [],
    microphone: [],
    geolocation: [],
    payment: [],
    usb: [],
  },
});

const API_CSP = "default-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";

const documentCsp = (nonce: string): string =>
  [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' https://static.cloudflareinsights.com`,
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self' https://cloudflareinsights.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

function scriptNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export const isDevServer = import.meta.env?.MODE === 'development';

export const responsePolicy = createMiddleware<AppEnv>(async (c, next) => {
  await next();

  if (c.req.path.startsWith('/api/')) {
    c.res.headers.set('Content-Security-Policy', API_CSP);
    c.res.headers.set('X-Robots-Tag', 'noindex, nofollow');
  } else if (isDevServer) {
    c.res.headers.delete('Content-Security-Policy');
  } else {
    c.res.headers.set('Content-Security-Policy', documentCsp(scriptNonce()));
  }

  if (new URL(c.req.url).protocol === 'https:') {
    c.res.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload');
  }
  if (!c.res.headers.has('Cache-Control')) c.res.headers.set('Cache-Control', 'no-store');
});
