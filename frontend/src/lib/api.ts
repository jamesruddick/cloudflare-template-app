import type { AppType } from '@worker';
import { hc } from 'hono/client';

export const api = hc<AppType>('/');

type ApiError = { success: false; error: { code: string; message: string } };

type ApiSuccess<T> = Exclude<T, ApiError>;

export class ApiFailure extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = 'ApiFailure';
  }
}

export const GENERIC_FAILURE = 'Something went wrong. Please try again.';

export function failureText(err: unknown): string {
  return err instanceof ApiFailure ? err.message : GENERIC_FAILURE;
}

type JsonResponse = { ok: boolean; status: number; json(): Promise<unknown> };

type BodyOf<R> = R extends { json(): Promise<infer B> } ? B : never;

export type ApiData<Endpoint extends (...args: never[]) => Promise<JsonResponse>> = ApiSuccess<BodyOf<Awaited<ReturnType<Endpoint>>>>;

export async function unwrap<R extends JsonResponse>(res: R): Promise<ApiSuccess<BodyOf<R>>> {
  const body = (await res.json().catch(() => null)) as unknown;
  if (!res.ok) {
    const err = body as ApiError | null;
    throw new ApiFailure(err?.error?.code ?? 'request_failed', err?.error?.message ?? GENERIC_FAILURE, res.status);
  }
  return body as ApiSuccess<BodyOf<R>>;
}
