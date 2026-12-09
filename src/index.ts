import { Hono } from 'hono';
import { HTTPException } from 'hono/http-exception';
import { apiError, notFound } from './http/response';
import { responsePolicy, securityHeaders } from './middleware/headers';
import { requestBodyLimit, sameOriginGuard } from './middleware/request-policy';
import { demoRoutes } from './routes/demo';
import { shellRoutes } from './routes/shell';
import type { AppEnv } from './types/env';

const app = new Hono<AppEnv>()
  .use('*', responsePolicy)
  .use('*', securityHeaders)
  .use('*', sameOriginGuard)
  .use('/api/*', requestBodyLimit)

  .route('/api', demoRoutes)
  .route('/', shellRoutes);

app.notFound(c => notFound(c));

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    const original = err.getResponse();
    const res = c.json(
      { success: false as const, error: { code: err.status === 401 ? 'unauthorized' : 'request_failed', message: err.message || 'Request failed.' } },
      err.status,
    );
    const challenge = original.headers.get('WWW-Authenticate');
    if (challenge) res.headers.set('WWW-Authenticate', challenge);
    return res;
  }
  console.error('Unhandled error:', c.req.method, c.req.path, err);
  return apiError(c, 500, 'internal_error', 'Something went wrong.');
});

export type AppType = typeof app;
export default app;
