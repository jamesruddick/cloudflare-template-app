# Cloudflare Template App

A full-stack starter that runs entirely on Cloudflare Workers: a [Hono](https://hono.dev) API and a
[React 19](https://react.dev) + [Tailwind CSS 4](https://tailwindcss.com) frontend, built by one
[Vite](https://vite.dev) pipeline and deployed as a single Worker.

## Features

- **One origin, one deploy.** The Worker serves the API and every document; hashed assets stay on the CDN.
- **End-to-end types.** The frontend calls the API through `hono/client`, typed from the Worker's routes.
- **Server-rendered, no flash.** The Worker renders each page with React and streams its `<head>`,
  canonical, JSON-LD and status code into the shell. First paint is the finished, styled page, crawlers
  see real content, and unknown URLs return a real 404.
- **D1 with migrations.** Numbered SQL files, applied the same way locally, in tests and in production.
- **Secure by default.** Strict CSP with no `unsafe-inline`, a same-origin guard on mutating requests,
  a body-size limit, HSTS and one JSON error envelope.
- **Real-runtime tests.** Vitest runs inside `workerd`; Playwright covers layout, UI wiring and
  axe WCAG 2.2 AA scans.
- **Accessible UI.** WCAG 2.2 AA, light and dark themes, from 320px phones to wide desktops.
- **Build info.** The header shows `Development` or `Production` (a dot to tap on narrow screens); the
  footer links the running commit,
  suffixed `+` when built from uncommitted changes.

## Quick start

Requires Node 26+ and Corepack (`corepack enable`), which pins pnpm to the version in `package.json`.

```sh
pnpm install
cp .dev.vars.example .dev.vars   # local secrets
pnpm db:migrate:local            # create the local D1 schema
pnpm dev                         # http://localhost:5173
```

## The demo

The home page is a working reference for each part of the stack. Replace it with your own app.

| Card                 | Endpoints                               | Shows                                                                                        |
| -------------------- | --------------------------------------- | -------------------------------------------------------------------------------------------- |
| Served From the Edge | `GET /api/edge`, `GET /api/hello`       | Data center, location, protocol, TLS, cipher and edge RTT from `request.cf`, plus round trip |
| API Health           | `GET /api/health`                       | D1 schema check and round-trip latency over 12 pings                                         |
| Protected API Demo   | `POST /api/login`, `GET /api/protected` | API key → 15-minute JWT → protected route; copy the token or a ready `curl`                  |
| Guestbook            | `GET` / `POST /api/messages`            | D1 reads and writes, live for everyone on the page; keeps only the newest 10                 |

Guestbook posters get a stable handle derived from their IP (an HMAC keyed off `JWT_SECRET`); the IP
itself is never stored or shown. The auth flow demonstrates the wiring only and is not production auth.

## Project structure

```
src/                   Worker: Hono app, routes, middleware, document rendering
  shared/              Code shared with the frontend (route metadata, limits)
frontend/src/          React app: pages, components, ui/ primitives, lib/
frontend/public/       Static files: _headers, icons, manifest, robots.txt
migrations/            D1 schema, one numbered file per change
tests/                 Vitest suite, run inside workerd
e2e/                   Playwright browser tests
wrangler.jsonc         Worker, assets, D1 and secrets configuration
```

Import aliases: `@/*` → `frontend/src/`, `@worker` → the Hono app's `AppType`, `@shared/*` → `src/shared/`,
`@ssr` → the server-render entry (`frontend/src/entry-server.tsx`).

## Scripts

| Command                      | Description                                                 |
| ---------------------------- | ----------------------------------------------------------- |
| `pnpm dev`                   | Dev server (frontend + Worker) on port 5173                 |
| `pnpm build`                 | Build client assets and the Worker into `dist/`             |
| `pnpm deploy`                | Build and deploy to Cloudflare                              |
| `pnpm typecheck`             | Type-check the Worker, frontend and e2e tests               |
| `pnpm lint` / `pnpm format`  | Check or apply Biome formatting and lint rules              |
| `pnpm test`                  | Vitest suite against a real `workerd`                       |
| `pnpm e2e`                   | Playwright layout and WCAG 2.2 AA tests against `pnpm dev`  |
| `pnpm types`                 | Regenerate `worker-configuration.d.ts` after config changes |
| `pnpm db:migrate:new <name>` | Create a numbered migration                                 |
| `pnpm db:migrate:local`      | Apply migrations to the local database                      |
| `pnpm db:migrate:remote`     | Apply migrations to production                              |
| `pnpm db:pull`               | Replace the local database with a copy of production        |

## Deploying

1. Create the database with `wrangler d1 create cloudflare-template-app` and paste the printed id into
   `database_id` in `wrangler.jsonc`.
2. Set the secrets: `wrangler secret put API_KEY` and `wrangler secret put JWT_SECRET`.
3. Apply migrations with `pnpm db:migrate:remote`, always before deploying code that needs them.
4. Deploy with `pnpm deploy`.

Before going live, set `SITE_ORIGIN` in `src/shared/seo.ts` and the sitemap URL in
`frontend/public/robots.txt`.

`pnpm build` copies `.dev.vars` into `dist/` so the build can run under `wrangler dev`. `dist/` is
gitignored; never publish it.

## Adding a page

Add the route to `frontend/src/App.tsx` **and** its metadata to `src/shared/seo.ts`. A route without
metadata is served as a 404 with `noindex`, and `tests/routes.test.ts` fails. Add the path to `PAGES` in
`e2e/a11y.e2e.ts` and `e2e/layout.e2e.ts` so it gets the accessibility and 320px checks.

## CI

GitHub Actions runs `types`, `lint`, `typecheck`, `build`, `test` and a dry-run deploy on every push and
pull request, with `pnpm audit` as a separate job. Dependabot updates npm packages and Actions weekly,
with a release cooldown.

## License

[MIT](LICENSE)
