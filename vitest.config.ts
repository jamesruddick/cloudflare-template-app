import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

const migrations = await readD1Migrations(path.resolve(import.meta.dirname, 'migrations'));

const assetHeaders = await readFile(path.resolve(import.meta.dirname, 'frontend/public/_headers'), 'utf8');

const appRoutes = await readFile(path.resolve(import.meta.dirname, 'frontend/src/App.tsx'), 'utf8');

export default defineConfig({
  define: {
    __BUILD_VERSION__: JSON.stringify({ commit: '', dirty: false }),
  },
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, 'frontend/src'),
      '@shared': path.resolve(import.meta.dirname, 'src/shared'),
      '@ssr': path.resolve(import.meta.dirname, 'frontend/src/entry-server.tsx'),
    },
  },
  plugins: [
    cloudflareTest({
      wrangler: { configPath: './wrangler.jsonc' },
      miniflare: {
        bindings: {
          API_KEY: 'test-api-key',
          JWT_SECRET: 'test-jwt-secret',
          TEST_MIGRATIONS: migrations,
          TEST_ASSET_HEADERS: assetHeaders,
          TEST_APP_ROUTES: appRoutes,
        },
        outboundService(request) {
          return new Response(`Unmocked outbound request in tests: ${request.method} ${request.url}`, {
            status: 502,
          });
        },
      },
    }),
  ],
  test: {
    setupFiles: ['./tests/setup.ts'],
  },
});
