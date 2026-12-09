declare namespace Cloudflare {
  interface Env {
    TEST_MIGRATIONS: import('@cloudflare/vitest-plugin').D1Migration[];

    TEST_ASSET_HEADERS: string;

    TEST_APP_ROUTES: string;
  }
}
