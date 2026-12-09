import type { Context } from 'hono';
import type { JwtVariables } from 'hono/jwt';

export type AppEnv = { Bindings: Env; Variables: JwtVariables };
export type AppContext = Context<AppEnv>;
