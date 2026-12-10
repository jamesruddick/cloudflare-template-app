# CLAUDE.md

Full-stack Cloudflare Workers template: Hono API + React 19 + Tailwind CSS 4, built by one Vite
pipeline and deployed as a single Worker. Derived projects keep the plumbing (build, RPC typing,
per-route documents, security headers, D1 migrations, tests) and replace the demo routes and UI.

The code carries almost no comments; the rules live here. Keep comments minimal and record any rule
a change must keep in this file. Tool directives (`biome-ignore`, `@ts-`, `/// <reference>`) stay.

## Commands

```sh
pnpm dev                    # Vite dev server, frontend + Worker on one origin, always :5173
pnpm build                  # wrangler types + frontend tsc + vite build -> dist/
pnpm typecheck              # wrangler types + tsc for worker, frontend and e2e
pnpm lint                   # biome check .
pnpm test                   # vitest inside workerd
pnpm e2e                    # Playwright against pnpm dev (local only)
pnpm db:migrate:local       # apply migrations/ to the local D1
pnpm exec vitest run tests/api.test.ts -t "name"   # single test
```

Document tests read the built shell: run `pnpm build` before `pnpm test` after touching
`frontend/index.html` (no build means every document returns 503).

## Hard rules

- Biome only (no ESLint/Prettier). It reports unused code as a warning and exits 0, so
  `noUnusedLocals`/`noUnusedParameters` are what fail CI on dead code.
- Keep the Hono method chain unbroken, in each router and in `src/index.ts`'s `.route()` chain.
  Separate `app.get(...)` statements lose route types and break the client.
- Use the RPC client (`hc`); never hand-typed `fetch`.
- Every route in `App.tsx` needs an entry in `src/shared/seo.ts`.
- No `style={{...}}` props: the CSP has no `unsafe-inline`. Use Tailwind classes.
- Never edit an applied migration; add a new numbered file.
- Every D1 table written at runtime stays bounded: prune in the same `batch` as the insert, as
  `POST /api/messages` does (`MESSAGE_LIMITS.kept`). No table may grow without limit.
- Never delete `frontend/public/_headers` or remove `run_worker_first`.
- Tests run in real `workerd`: no jsdom, no runtime mocks, no `@cloudflare/workers-types`.
- No `vite build` inside `frontend/`; bundling happens at the root.
- `dependencies` only for what ships in the Worker (e.g. `hono`); everything else is a dev dependency.
  React also ships in the Worker for server rendering; it stays in `frontend/package.json`.
- No CORS middleware: the app is same-origin by design.
- Nothing may flash on load, on any page. Every document is server-rendered and its CSS is linked
  from `index.html` (never imported from JS). The first render must match on server and client: no
  `window`, `document`, storage, `Date.now()` or random values in render or `useState` initializers;
  read them in effects. Loading states are skeletons, not empty space.

## Architecture

### Build and workspace

`vite.config.ts` (root) sets `root: "frontend"`; `@cloudflare/vite-plugin` reads `wrangler.jsonc` and
builds `dist/client/` plus the Worker in one `vite build`. Vite plugins live in the root
`package.json`. Two pnpm packages (`.` and `frontend/`) exist only for separate tsconfig and
dependency concerns; shared compiler options go in `tsconfig.base.json`.

`vite.config.ts` also injects `__BUILD_VERSION__` (`{ commit, dirty }`, shown in the footer) and
hard-fails `pnpm dev` when a secret in `wrangler.jsonc` `secrets.required` is missing from
`.dev.vars` or the shell. Builds skip that check.

### Layout

```
src/index.ts             Middleware, then one .route() chain; exports AppType
src/routes/demo.ts       Demo API: health, hello, edge, messages, login, protected (replace it)
src/routes/shell.ts      Catch-all: JSON 404 for /api, files to ASSETS, documents via renderDocument
src/document.ts          Streams each route's <head> and server-rendered app into the shell
src/ssr.d.ts             Types `@ssr` for the Worker tsconfig, which has no DOM or JSX
src/shared/              DOM-free, Workers-free code imported by both sides (seo.ts, messages.ts)
src/http/                response.ts (error envelope), html.ts, visitor.ts (guestbook handles)
src/middleware/          headers.ts (CSP, nonce, HSTS, cache), request-policy.ts (guards)
frontend/src/
  App.tsx                Route table (`routes`), shared by main.tsx and entry-server.tsx
  main.tsx               Hydrates the server render (`data-ssr`), else renders from scratch
  entry-server.tsx       renderApp(request): the route tree rendered to HTML in the Worker
  components/ui/         Primitives, re-exported from index.ts
  components/            Layout, ErrorBoundary, Logo, demo widgets (AuthDemo, EdgeCard, HealthCard, Guestbook)
  pages/                 One named export per route
  lib/                   api.ts (RPC client), use-*.ts hooks, format.ts
tests/                   Vitest (*.test.ts); helpers.ts, setup.ts
e2e/                     Playwright (*.e2e.ts); fixtures.ts blocks off-localhost requests
```

Component files are PascalCase after their main export; all other files are kebab-case. Group by
kind (`components/`, `pages/`, `lib/`), not by feature. Self-contained widgets own their state.

### Aliases and imports

`@/*` → `frontend/src/`, `@worker` → `src/index.ts`, `@shared/*` → `src/shared/`, `@ssr` →
`frontend/src/entry-server.tsx`. Declare an alias in `vite.config.ts` **and** the tsconfigs (`@`,
`@shared` and `@ssr` also in `vitest.config.ts`; the Worker tsconfig types `@ssr` through
`src/ssr.d.ts`, so keep that in step with `renderApp`); `paths` need a
leading `./` (no `baseUrl`). The chain Vite's config loader imports (`vite-plugins.ts` →
`src/shared/seo.ts`) uses explicit `.ts` specifiers; everything else is extensionless.

### RPC and errors

Handlers do HTTP only. Errors go through `apiError(c, status, code, message)` →
`{ success: false, error: { code, message } }`. Never annotate a handler's return as `Response`; that
erases its body type from the client. `onError` reshapes `HTTPException`s into the envelope and never
echoes `err.message`.

Client calls go through `unwrap(res)`, which infers the success body (name a type with
`ApiData<typeof api.api.health.$get>`) or throws `ApiFailure`. Show errors with `failureText(err)`.

### Documents and routing

`run_worker_first` sends every document to the Worker; hashed assets and fixed-name files in
`frontend/public/` are excluded. **A new file in `frontend/public/` needs a `!/` exclusion**, or each
request costs an invocation.

`renderDocument` streams title, description, OG/Twitter tags, robots, canonical and JSON-LD from
`resolveRouteMeta(pathname)`, and puts `renderApp(request)` into `#root` with `data-ssr`, which the
client hydrates. If the server render throws, it logs and falls back to an `sr-only` crawler body
and the client renders from scratch. The render emits no inline scripts (`hydrate={false}`, no
loaders), so it needs no nonce; adding loaders means passing hydration data under the nonce.
`useRouteHead()` (called once, in `Layout`) reapplies the head on client navigation. Pages never set
their own head; they may read `useRouteMeta()`.

- HTMLRewriter only rewrites tags that exist: removing a meta tag from `index.html` removes it everywhere.
- `index.html` comments are stripped at build. `sitemap.xml` is generated from `ENTRY_POINTS`.
- `SITE_ORIGIN` in `seo.ts` feeds canonicals, `og:url` and the sitemap; `robots.txt` restates it.
- `boot.css` holds first-paint colours and `.sr-only`; keep it tiny and in step with `Layout`. Its
  unlayered `.sr-only` beats Tailwind's `not-sr-only`, so hide responsively with `max-*:sr-only`.
- `viewport-fit=cover` is on; edge elements pad with `env(safe-area-inset-*)`.

### Generated types

`worker-configuration.d.ts` (gitignored) defines `Env`; regenerate with `pnpm types` after editing
`wrangler.jsonc`. `src/vite-env.d.ts` declares `import.meta.env` by hand to keep DOM types out of the
Worker.

## UI

Every screen works from 320px wide (the floor: `body` has `min-width: 20rem`; below 380px the `max-xs:`
variant tightens padding) up to large desktops: no sideways scroll, no clipped text, touch
and pointer both comfortable. Check 320, 768 and 1440 before finishing. UI copy is professional,
concise and friendly, in Title Case for headings, labels and buttons.

Primitives in `components/ui/` accept `ComponentProps<element>`, spread props and compose `className`
onto a `base` constant. Reuse them instead of copying class strings.

- `Card` / `CardTitle` (heading row with optional `icon` and `meta`). Cards are `@container`s: size
  card internals with container variants (`@xs:`, `@md:`), not viewport breakpoints.
- `Button` / `ButtonLink`: `variant` and `size`; size with `size`, never padding classes. Defaults to
  `type="button"`. While an action is in flight use `aria-disabled` and ignore the click, not
  `disabled`, which drops keyboard focus.
- `CopyButton`: a `ghost`/`xs` button that copies `text`, swaps its label to Copied without
  shifting width, and announces the result.
- `Input`: 16px text on touch devices (`sm:pointer-fine:text-sm`) so iOS doesn't zoom on focus.
- `Stats`, `Sparkline` (pass a text `label` summarising the data), `Skeleton`, `SkeletonText`.

Loading states render the final markup with `SkeletonText` around sample text of similar length, so
placeholders share the real line metrics, then swap values in with `animate-fade-in` (opacity only).
Never size a placeholder by guesswork: any mismatch shows as a layout shift. `html` reserves the
scrollbar gutter for the same reason.
Widgets that fetch on mount use `useApiData(load)` with a module-level `load`.
The guestbook stays live by polling `GET /api/messages` every 5 s while the tab is visible and its
Live toggle is on, and merges new rows by id. Its relative times count up in real time: the list
re-renders only when a label changes (`nextChangeIn`; every second under a minute old), never while
hidden (the Live toggle pauses new messages, not the clock), and waits at most an hour (browser timers overflow past ~24.8 days). Messages are
separated by hairline dividers inset to the text column. Times show in full (`timeAgo`) and switch
to `timeAgoShort` only when the card is too narrow for one line (`@max-[18.5rem]`); future times
read as now.

The header shows the environment as a labelled badge, or below 400px as a dot that reveals it on
hover, tap or keyboard focus (Escape closes it).

At `xl` the home cards size to their content: the bottom row is as tall as the auth card needs to
show How It Works, and the footer stays at the bottom of the viewport. Spare height is split by
`main`'s `before:`/`after:` spacers: up to 40px above the title, the rest below the cards. The
`short:` variant (viewport ≤1000px tall) only tightens spacing, the chart and the token. Card
descriptions and How It Works never change.

### Errors

Route `errorElement`s handle errors (`RouteCrashPage`): a pathless wrapper route keeps the layout,
the layout route's own `errorElement` renders standalone, and a thrown 404 renders `NotFound`.
`ErrorBoundary` only guards what sits outside the router. Never show `error.message` to visitors. If
you add `lazy` routes, resolve a failed import to a component that rethrows on render.

### Accessibility (WCAG 2.2 AA)

- Keep the skip link and `<main id="main" tabIndex={-1}>`; pages render inside that `main`.
- Keep the global `:focus-visible` ring; never `focus:outline-none` a control.
- `prefers-reduced-motion` collapses all animation in `index.css`.
- Text on light surfaces is `slate-500` or darker (`slate-400` fails 4.5:1).
- Touch targets are at least 24px. Scrollable regions are keyboard-focusable.
- No ARIA role without its keyboard contract.
- Form fields have a visible label or `sr-only` label, a 3:1 boundary (`Input` handles it), and on
  error `aria-invalid` plus `aria-describedby` pointing at the message.
- Announce async results (posted, new messages, failures) through an `aria-live` region.
- Nothing moves or auto-updates for more than 5 s without a pause control: no infinite animations,
  no ticking countdowns, and live data gets a toggle (the guestbook's Live button).
- Text must survive WCAG text-spacing overrides: use `min-h-*`, not fixed heights, around text.
- `e2e/a11y.e2e.ts` runs axe with the WCAG 2.2 AA tags on every page, light and dark, at 320 and
  1440px, after loading settles. Add new routes to its `PAGES`. Axe catches only part of WCAG; the
  rules above still apply.

## Security

| Scope         | Source                     | Policy                                           |
| ------------- | -------------------------- | ------------------------------------------------ |
| `/api/*`      | `API_CSP` in `headers.ts`  | `default-src 'none'`, `X-Robots-Tag: noindex`    |
| Documents     | `documentCsp(nonce)`       | App policy plus a per-request `script-src` nonce |
| Static assets | `frontend/public/_headers` | App policy without the nonce                     |

The document CSP and `_headers` must match byte for byte minus the nonce (`api.test.ts` asserts
it). Documents never get `default-src 'none'`. The nonce exists only for Cloudflare's injected
scripts. Drop the `cloudflareinsights` hosts from both files if Web Analytics is unused.

- `responsePolicy` is registered before `securityHeaders` so it has the last word. It omits the CSP
  under `pnpm dev` (gate on `MODE === 'development'`, not `DEV`, which vitest also sets) and sends
  HSTS only over https.
- `sameOriginGuard` refuses mutating requests with a foreign `Sec-Fetch-Site` or `Origin` (covers JSON,
  unlike `hono/csrf`). `requestBodyLimit` caps `/api/*` bodies at 64 KB.
- `Permissions-Policy` denies camera, microphone, geolocation, payment and USB in both header sources.
- Auth is a demo: `API_KEY` → 15-minute HS256 JWT. Guestbook handles are an HMAC of
  `CF-Connecting-IP` keyed off `JWT_SECRET`; the IP is never stored or returned.

## SEO and caching

- Robots policies: `index`, `noindex-follow`, `noindex`. Keep private pages out with `noindex`, not
  `robots.txt`. Add follow links for interior pages in `crawlLinksFor`.
- No `og:image` yet: add a 1200×630 PNG, tags in `index.html`, rewrites in `document.ts` and
  `use-route-head.ts`, and switch `twitter:card` to `summary_large_image`.
- Icons (`favicon.svg`, `apple-touch-icon.png` square and opaque, `icon-192/512.png`) draw the same
  mark as `Logo.tsx`; regenerate all of them on a rebrand.
- `/assets/*` is immutable for a year; fixed-name files revalidate daily. Documents get
  `s-maxage=300, must-revalidate` and a per-route ETag (never pass the shell's ETag through). API
  responses default to `no-store`.

## Testing

Vitest runs in `workerd` with its own bindings (not `.dev.vars`) and its own `__BUILD_VERSION__`,
and receives the migrations, `_headers` and `App.tsx` source as bindings. Outbound `fetch` returns
502; stub it when needed.
`tests/setup.ts` migrates a fresh D1 per file; never truncate `d1_migrations`.

Test the full request cycle with `request` / `postJson` / `errorCode` from `tests/helpers.ts`; don't
import handlers. `SELF` bypasses `run_worker_first` and `_headers`; document tests need a build.

Playwright files are `*.e2e.ts` (Vitest collects `*.test.ts`). They reuse `pnpm dev` on :5173, block
off-localhost requests, keep no screenshot baselines, and need `pnpm db:migrate:local` first.
`layout.e2e.ts` checks for sideways scroll at 320, 768 and 1440px; `a11y.e2e.ts` runs
`@axe-core/playwright`. Both list routes in `PAGES`.

## Deployment

- `deploy:worker` passes `-c dist/cloudflare_template_app/wrangler.json`; the folder follows the
  Worker `name` (dashes → underscores). A bare `wrangler deploy` silently re-bundles from
  `wrangler.jsonc` instead of shipping the Vite build.
- `compatibility_date` is capped by the `workerd` that `@cloudflare/vitest-plugin` pins; a later date
  fails every test. Check `pnpm why workerd -r` and run `pnpm test` after a bump.
- `--env` is ignored by the generated config. Use the plugin's `config` customizer (function form).
- D1: set the real `database_id` before the first deploy. Run `pnpm db:migrate:remote` before
  deploying code that needs it. Local state lives in `frontend/.wrangler/state`. `pnpm db:pull`
  overwrites the local database.
- Secrets (`API_KEY`, `JWT_SECRET`) are declared in `secrets.required`: `.dev.vars` locally,
  `wrangler secret put` in production. Changing `JWT_SECRET` changes every guestbook handle.
- CI (`.github/workflows/ci.yml`): `types` → `lint` → `typecheck` → `build` → `test` → dry-run
  deploy, with `pnpm audit` as a separate job. Actions are pinned to commit SHAs; update the SHA and
  its `# vX.Y.Z` comment together. Node comes from `.node-version`.
- Dependabot covers npm (one entry for the whole workspace) and Actions weekly. Its `cooldown` is the
  supply-chain guard that binds; pnpm's `minimumReleaseAge` does not apply to Dependabot.
