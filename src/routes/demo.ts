import { Hono } from 'hono';
import { jwt, sign } from 'hono/jwt';
import { validator } from 'hono/validator';
import { apiError } from '../http/response';
import { visitorName } from '../http/visitor';
import { MESSAGE_LIMITS } from '../shared/messages';
import type { AppEnv } from '../types/env';

const JWT_EXPIRY_SECONDS = 15 * 60;

type Message = { id: number; name: string; body: string; createdAt: string };

function textField(value: unknown, max: number): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  return text.length > 0 && text.length <= max ? text : null;
}

export const demoRoutes = new Hono<AppEnv>()
  .get('/health', async c => {
    const schema = await c.env.DB.prepare("SELECT value FROM app_meta WHERE key = 'schema_version'").first<{ value: string }>();
    return c.json({ status: 'ok', schema: schema?.value ?? null, timestamp: new Date().toISOString() });
  })
  .get('/hello', c => c.json({ message: 'Hello from Cloudflare Workers edge!' }))
  .get('/edge', c => {
    const cf = c.req.raw.cf as IncomingRequestCfProperties | undefined;
    return c.json({
      colo: cf?.colo ?? null,
      country: cf?.country ?? null,
      city: cf?.city ?? null,
      httpProtocol: cf?.httpProtocol ?? null,
      tlsVersion: cf?.tlsVersion ?? null,
      tlsCipher: cf?.tlsCipher ?? null,
      edgeRtt: cf?.clientTcpRtt ?? null,
    });
  })
  .get('/messages', async c => {
    const { results } = await c.env.DB.prepare('SELECT id, name, body, created_at AS createdAt FROM messages ORDER BY id DESC LIMIT ?')
      .bind(MESSAGE_LIMITS.kept)
      .all<Message>();
    const you = await visitorName(c.req.header('CF-Connecting-IP'), c.env.JWT_SECRET);
    return c.json({ messages: results, you });
  })
  .post(
    '/messages',
    validator('json', (value: { body?: unknown }, c) => {
      const body = textField(value?.body, MESSAGE_LIMITS.body);
      if (!body) return apiError(c, 400, 'invalid_message', `Write a message of up to ${MESSAGE_LIMITS.body} characters.`);
      return { body };
    }),
    async c => {
      const { body } = c.req.valid('json');
      const name = await visitorName(c.req.header('CF-Connecting-IP'), c.env.JWT_SECRET);
      const [inserted] = await c.env.DB.batch<Message>([
        c.env.DB.prepare('INSERT INTO messages (name, body) VALUES (?, ?) RETURNING id, name, body, created_at AS createdAt').bind(name, body),
        c.env.DB.prepare('DELETE FROM messages WHERE id NOT IN (SELECT id FROM messages ORDER BY id DESC LIMIT ?)').bind(MESSAGE_LIMITS.kept),
      ]);
      const message = inserted?.results[0];
      if (!message) return apiError(c, 500, 'internal_error', 'Something went wrong.');
      return c.json({ message }, 201);
    },
  )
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
