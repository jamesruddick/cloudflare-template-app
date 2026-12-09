import type { AppContext } from '../types/env';

type ErrorStatus = 400 | 401 | 403 | 404 | 413 | 429 | 500 | 503;

type ApiErrorBody = { success: false; error: { code: string; message: string } };

export function apiError(c: AppContext, status: ErrorStatus, code: string, message: string) {
  const body: ApiErrorBody = { success: false, error: { code, message } };
  return c.json(body, status);
}

export type ErrorResponse = ReturnType<typeof apiError>;

export function notFound(c: AppContext): ErrorResponse {
  return apiError(c, 404, 'not_found', 'Not found.');
}

export function plainNotFound(c: AppContext): Response {
  return c.text('Not Found', 404);
}
