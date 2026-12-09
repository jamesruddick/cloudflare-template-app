import { type RouteMeta, resolveRouteMeta, robotsContent, SITE_NAME, SITE_ORIGIN } from '@shared/seo';
import { useEffect, useMemo } from 'react';
import { useLocation } from 'react-router';

function setMeta(selector: string, value: string): void {
  for (const tag of document.querySelectorAll<HTMLMetaElement>(selector)) tag.content = value;
}

export function useRouteMeta(): RouteMeta {
  const { pathname } = useLocation();
  return useMemo(() => resolveRouteMeta(pathname), [pathname]);
}

export function useRouteHead(): void {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = resolveRouteMeta(pathname);
    const title = `${meta.title} - ${SITE_NAME}`;
    const canonical = meta.canonical ? `${SITE_ORIGIN}${meta.canonical}` : undefined;

    document.title = title;
    setMeta('meta[name="description"], meta[property="og:description"], meta[name="twitter:description"]', meta.description);
    setMeta('meta[property="og:title"], meta[name="twitter:title"]', title);
    setMeta('meta[name="robots"]', robotsContent(meta.robots));
    setMeta('meta[property="og:url"]', canonical ?? `${SITE_ORIGIN}/`);

    for (const stale of document.querySelectorAll('link[rel="canonical"], script[type="application/ld+json"]')) {
      stale.remove();
    }
    if (canonical) {
      const link = document.createElement('link');
      link.rel = 'canonical';
      link.href = canonical;
      document.head.appendChild(link);
    }
    for (const obj of meta.jsonLd) {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(obj);
      document.head.appendChild(script);
    }
  }, [pathname]);
}
