export const SITE_NAME = 'Cloudflare Template App';
export const SITE_ORIGIN = 'https://example.com';

const DEFAULT_DESCRIPTION =
  'A full-stack Cloudflare Workers starter: a Hono API and server-rendered React with Tailwind CSS, D1, end-to-end types and tests, deployed as one Worker.';

type RobotsPolicy = 'index' | 'noindex-follow' | 'noindex';

export type RouteMeta = {
  title: string;
  description: string;
  canonical?: string;
  robots: RobotsPolicy;
  h1: string;
  jsonLd: unknown[];
  status: 200 | 404;
};

const PREVIEW_DIRECTIVES = 'max-image-preview:large, max-snippet:-1, max-video-preview:-1';

export function robotsContent(policy: RobotsPolicy): string {
  if (policy === 'noindex') return 'noindex, nofollow';
  if (policy === 'noindex-follow') return 'noindex, follow';
  return `index, follow, ${PREVIEW_DIRECTIVES}`;
}

export const NOT_FOUND_TITLE = 'Page Not Found';

export function documentTitle(meta: Pick<RouteMeta, 'title'>): string {
  return meta.title === SITE_NAME ? SITE_NAME : `${meta.title} - ${SITE_NAME}`;
}

const ROUTES: Record<string, Omit<RouteMeta, 'status' | 'canonical'>> = {
  '/': {
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    robots: 'index',
    h1: SITE_NAME,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: SITE_NAME,
        url: `${SITE_ORIGIN}/`,
      },
    ],
  },
};

function normalize(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname || '/';
}

export function resolveRouteMeta(pathname: string): RouteMeta {
  const path = normalize(pathname);
  const route = ROUTES[path];
  if (route) {
    return { ...route, canonical: route.robots === 'index' ? path : undefined, status: 200 };
  }
  return {
    title: NOT_FOUND_TITLE,
    description: 'Nothing lives at this address.',
    robots: 'noindex',
    h1: NOT_FOUND_TITLE,
    jsonLd: [],
    status: 404,
  };
}

export const ENTRY_POINTS: { href: string; label: string }[] = [{ href: '/', label: 'Home' }];

export function crawlLinksFor(_pathname: string): { href: string; label: string }[] {
  return [...ENTRY_POINTS];
}
