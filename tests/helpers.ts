import { SELF } from 'cloudflare:test';

export const ORIGIN = 'https://example.test';

export function request(path: string, init: RequestInit = {}): Promise<Response> {
  return SELF.fetch(`${ORIGIN}${path}`, { redirect: 'manual', ...init });
}

export function postJson(path: string, body: unknown, init: RequestInit = {}): Promise<Response> {
  return request(path, {
    method: 'POST',
    ...init,
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', ...init.headers },
    body: JSON.stringify(body),
  });
}

type ErrorBody = { success: false; error: { code: string; message: string } };
export const errorCode = async (res: Response): Promise<string> => (await res.json<ErrorBody>()).error.code;
