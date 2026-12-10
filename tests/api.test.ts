import { env, SELF } from 'cloudflare:test';
import { MESSAGE_LIMITS } from '@shared/messages';
import { describe, expect, it } from 'vitest';
import { errorCode, postJson, request } from './helpers';

describe('Worker API Routes', () => {
  it('GET /api/health returns 200 and reads the migrated schema', async () => {
    const response = await request('/api/health');
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data).toHaveProperty('status', 'ok');
    expect(data).toHaveProperty('schema', '1');
  });

  it('GET /api/health returns a valid ISO timestamp', async () => {
    const response = await request('/api/health');
    const data = await response.json<{ timestamp: string }>();
    const parsed = new Date(data.timestamp);
    expect(parsed.toISOString()).toBe(data.timestamp);
  });

  it('GET /api/hello returns a greeting message', async () => {
    const response = await request('/api/hello');
    expect(response.status).toBe(200);

    const data = await response.json();
    expect(data).toHaveProperty('message');
  });

  it('answers an unknown API path with the JSON 404 envelope, not the document shell', async () => {
    const response = await request('/api/no-such-route');
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe('not_found');
  });

  it('answers a non-GET to an unknown path with the same 404', async () => {
    const response = await request('/no-such-thing', { method: 'DELETE' });
    expect(response.status).toBe(404);
    expect(await errorCode(response)).toBe('not_found');
  });

  it('POST /api/login rejects a request with no API key header', async () => {
    const response = await request('/api/login', { method: 'POST' });
    expect(response.status).toBe(401);
    expect(await errorCode(response)).toBe('invalid_api_key');
  });

  it('POST /api/login rejects an invalid API key', async () => {
    const response = await request('/api/login', {
      method: 'POST',
      headers: { 'x-api-key': 'wrong-key' },
    });
    expect(response.status).toBe(401);
  });

  it('POST /api/login issues a JWT for a valid API key', async () => {
    const response = await request('/api/login', {
      method: 'POST',
      headers: { 'x-api-key': 'test-api-key' },
    });
    expect(response.status).toBe(200);

    const data = await response.json<{ token: string; expiresIn: number }>();
    expect(typeof data.token).toBe('string');
    expect(data.expiresIn).toBeGreaterThan(0);
  });

  it('GET /api/protected rejects requests without a token, in the error envelope', async () => {
    const response = await request('/api/protected');
    expect(response.status).toBe(401);
    expect(await errorCode(response)).toBe('unauthorized');
  });

  it('GET /api/protected rejects a malformed Bearer token', async () => {
    const response = await request('/api/protected', {
      headers: { Authorization: 'Bearer not.a.valid.jwt' },
    });
    expect(response.status).toBe(401);
  });

  it('GET /api/protected accepts a token minted by /api/login', async () => {
    const loginResponse = await request('/api/login', {
      method: 'POST',
      headers: { 'x-api-key': 'test-api-key' },
    });
    const { token } = await loginResponse.json<{ token: string }>();

    const response = await request('/api/protected', {
      headers: { Authorization: `Bearer ${token}` },
    });
    expect(response.status).toBe(200);

    const data = await response.json<{ payload: Record<string, unknown> }>();
    expect(data.payload).toHaveProperty('sub', 'demo-client');
  });
});

describe('Demo: edge and messages', () => {
  type Message = { id: number; name: string; body: string; createdAt: string };

  it('GET /api/edge answers with the request location fields', async () => {
    const response = await request('/api/edge');
    expect(response.status).toBe(200);
    const data = await response.json();
    for (const key of ['colo', 'country', 'city', 'httpProtocol', 'tlsVersion', 'tlsCipher', 'edgeRtt']) expect(data).toHaveProperty(key);
  });

  it('POST /api/messages stores a trimmed message under a name derived from the IP, and GET lists it first', async () => {
    const ip = { 'CF-Connecting-IP': '203.0.113.7' };
    const created = await postJson('/api/messages', { name: 'Mallory', body: ' Hello D1 ' }, { headers: ip });
    expect(created.status).toBe(201);
    const { message } = await created.json<{ message: Message }>();
    expect(message.body).toBe('Hello D1');
    expect(message.name).toMatch(/^Guest [0-9A-F]{6}$/);
    expect(message.name).not.toContain('203.0.113');
    expect(new Date(message.createdAt).toISOString()).toBe(message.createdAt);

    const list = await (await request('/api/messages', { headers: ip })).json<{ messages: Message[]; you: string }>();
    expect(list.messages[0]).toEqual(message);
    expect(list.you).toBe(message.name);
  });

  it('gives different IPs different names, and the same IP the same name', async () => {
    const youFor = async (ip: string) => (await (await request('/api/messages', { headers: { 'CF-Connecting-IP': ip } })).json<{ you: string }>()).you;
    expect(await youFor('198.51.100.1')).toBe(await youFor('198.51.100.1'));
    expect(await youFor('198.51.100.1')).not.toBe(await youFor('198.51.100.2'));
  });

  it('POST /api/messages rejects empty, oversized and malformed input', async () => {
    for (const body of [{ body: ' ' }, { body: 'x'.repeat(MESSAGE_LIMITS.body + 1) }, { body: 1 }, {}]) {
      const response = await postJson('/api/messages', body);
      expect(response.status).toBe(400);
      expect(await errorCode(response)).toBe('invalid_message');
    }
    const notJson = await request('/api/messages', { method: 'POST', headers: { 'Sec-Fetch-Site': 'same-origin' }, body: 'nope' });
    expect(notJson.status).toBe(400);
  });

  it('keeps only the newest messages in D1 and returns them newest first', async () => {
    for (let i = 0; i < MESSAGE_LIMITS.kept + 5; i++) await postJson('/api/messages', { body: `m${i}` });
    const { messages } = await (await request('/api/messages')).json<{ messages: Message[] }>();
    expect(messages).toHaveLength(MESSAGE_LIMITS.kept);
    expect(messages[0]?.body).toBe(`m${MESSAGE_LIMITS.kept + 4}`);
    const { count } = (await env.DB.prepare('SELECT COUNT(*) AS count FROM messages').first<{ count: number }>()) ?? { count: 0 };
    expect(count).toBe(MESSAGE_LIMITS.kept);
  });
});

describe('Request guards', () => {
  it('refuses a cross-site POST', async () => {
    const response = await request('/api/login', {
      method: 'POST',
      headers: { 'x-api-key': 'test-api-key', 'Sec-Fetch-Site': 'cross-site' },
    });
    expect(response.status).toBe(403);
    expect(await errorCode(response)).toBe('cross_origin');
  });

  it('refuses a POST from a foreign Origin when Sec-Fetch-Site is absent', async () => {
    const response = await request('/api/login', {
      method: 'POST',
      headers: { 'x-api-key': 'test-api-key', Origin: 'https://evil.example' },
    });
    expect(response.status).toBe(403);
  });

  it('accepts a same-origin POST and one with neither header (curl)', async () => {
    const browser = await request('/api/login', {
      method: 'POST',
      headers: { 'x-api-key': 'test-api-key', 'Sec-Fetch-Site': 'same-origin' },
    });
    expect(browser.status).toBe(200);
    const curl = await request('/api/login', { method: 'POST', headers: { 'x-api-key': 'test-api-key' } });
    expect(curl.status).toBe(200);
  });

  it('rejects an oversized body before any handler parses it', async () => {
    const response = await postJson('/api/login', { padding: 'x'.repeat(70 * 1024) });
    expect(response.status).toBe(413);
    expect(await errorCode(response)).toBe('payload_too_large');
  });
});

describe('Security Headers', () => {
  it('locks API responses down to default-src none, with no nonce', async () => {
    const response = await request('/api/health');
    const csp = response.headers.get('Content-Security-Policy');
    expect(csp).toContain("default-src 'none'");
    expect(csp).not.toContain("script-src 'self'");
    expect(csp).not.toContain('nonce-');
    expect(csp).toContain("frame-ancestors 'none'");
  });

  it('keeps the API out of the index, where no meta tag can reach', async () => {
    const response = await request('/api/health');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex, nofollow');
  });

  it('sets Strict-Transport-Security with preload over https', async () => {
    const response = await request('/api/health');
    const hsts = response.headers.get('Strict-Transport-Security');
    expect(hsts).toContain('max-age=31536000');
    expect(hsts).toContain('includeSubDomains');
    expect(hsts).toContain('preload');
  });

  it('omits Strict-Transport-Security over plain http', async () => {
    const response = await SELF.fetch('http://localhost/api/health');
    expect(response.headers.get('Strict-Transport-Security')).toBeNull();
  });

  it('defaults API responses to no-store', async () => {
    const response = await request('/api/health');
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('sets the hardening headers', async () => {
    const response = await request('/api/health');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    expect(response.headers.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
  });

  it('sets Permissions-Policy restricting sensitive features', async () => {
    const policy = (await request('/api/health')).headers.get('Permissions-Policy') ?? '';
    for (const feature of ['camera', 'microphone', 'geolocation', 'payment', 'usb']) {
      expect(policy).toContain(`${feature}=()`);
    }
  });

  it('puts a fresh 16-byte script nonce on every document', async () => {
    const nonceOf = async (path: string) => {
      const csp = (await request(path)).headers.get('Content-Security-Policy') ?? '';
      return /script-src [^;]*'nonce-([A-Za-z0-9+/=]+)'/.exec(csp)?.[1];
    };
    const first = await nonceOf('/');
    expect(first).toBeDefined();
    expect(atob(first ?? '')).toHaveLength(16);
    expect(await nonceOf('/')).not.toBe(first);
  });

  it('keeps the asset CSP in step with the document CSP', async () => {
    const documentCsp = (await request('/')).headers.get('Content-Security-Policy') ?? '';
    const assetCsp = /^\s*Content-Security-Policy:\s*(.+)$/m.exec(env.TEST_ASSET_HEADERS)?.[1]?.trim();

    expect(assetCsp).toBeDefined();
    expect(documentCsp.replace(/'nonce-[^']+' ?/, '')).toBe(assetCsp);
  });
});
