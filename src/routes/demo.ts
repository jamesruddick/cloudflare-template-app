import { Hono } from 'hono';
import { jwt, sign } from 'hono/jwt';
import { apiError } from '../http/response';
import type { AppEnv } from '../types/env';

const JWT_EXPIRY_SECONDS = 15 * 60;

export const demoRoutes = new Hono<AppEnv>()
  .get('/health', async c => {
    const schema = await c.env.DB.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").first<{ value: string }>();
    return c.json({ status: 'ok', schema: schema?.value ?? null, timestamp: new Date().toISOString() });
  })
  .get('/hello', c => c.json({ message: 'Hello from Cloudflare Workers edge!' }))
  .post('/login', async c => {
    const apiKey = c.req.header('x-api-key');
    if (!apiKey || apiKey !== c.env.API_KEY) {
      return apiError(c, 401, 'invalid_api_key', 'Invalid API key.');
    }

    const now = Math.floor(Date.now() / 1000);
    const token = await sign({ sub: 'demo-client', iat: now, exp: now + JWT_EXPIRY_SECONDS }, c.env.JWT_SECRET, 'HS256');

    return c.json({ token, expiresIn: JWT_EXPIRY_SECONDS });
  })
  .get(
    '/protected',
    (c, next) => jwt({ secret: c.env.JWT_SECRET, alg: 'HS256' })(c, next),
    c => c.json({ message: 'You reached a protected route', payload: c.get('jwtPayload') }),
  );
