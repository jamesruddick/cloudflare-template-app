import { renderApp } from '@ssr';
import { escapeHtml } from './http/html';
import { crawlLinksFor, documentTitle, resolveRouteMeta, robotsContent, SITE_ORIGIN } from './shared/seo';

function jsonLdScript(value: unknown): string {
  return `<script type="application/ld+json">${JSON.stringify(value).replace(/</g, '\\u003c')}</script>`;
}

function seoBody(meta: ReturnType<typeof resolveRouteMeta>, pathname: string): string {
  const links = crawlLinksFor(pathname)
    .map(l => `<li><a href="${escapeHtml(l.href)}">${escapeHtml(l.label)}</a></li>`)
    .join('');
  return `<div class="sr-only"><h1>${escapeHtml(meta.h1)}</h1><p>${escapeHtml(meta.description)}</p><nav aria-label="Site"><ul>${links}</ul></nav></div>`;
}

function hashPath(value: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

function documentEtag(shell: Response, pathname: string): string | undefined {
  const shellTag = shell.headers.get('ETag');
  if (!shellTag) return undefined;
  return `W/"${shellTag.replace(/^W\//, '').replaceAll('"', '')}-${hashPath(pathname)}"`;
}

function matchesEtag(header: string | null, etag: string): boolean {
  if (!header) return false;
  if (header.trim() === '*') return true;
  return header.split(',').some(candidate => candidate.trim() === etag);
}

const DOCUMENT_CACHE_CONTROL = 'public, max-age=0, s-maxage=300, must-revalidate';

export async function renderDocument(assets: Fetcher, request: Request, url: URL): Promise<Response> {
  const meta = resolveRouteMeta(url.pathname);

  const shell = await assets.fetch(new URL('/index.html', url));
  if (!shell.ok) {
    console.error('Document shell unavailable:', shell.status, url.pathname);
    return new Response('Service Unavailable', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  const etag = meta.status === 200 ? documentEtag(shell, url.pathname) : undefined;
  if (etag && matchesEtag(request.headers.get('If-None-Match'), etag)) {
    return new Response(null, { status: 304, headers: { ETag: etag, 'Cache-Control': DOCUMENT_CACHE_CONTROL } });
  }

  const app = await renderApp(request).catch((err: unknown) => {
    console.error('Server render failed:', url.pathname, err);
    return null;
  });
  const title = documentTitle(meta);
  const canonical = meta.canonical ? `${SITE_ORIGIN}${meta.canonical}` : undefined;
  const setContent = (value: string) => ({
    element(el: { setAttribute(name: string, value: string): void }) {
      el.setAttribute('content', value);
    },
  });

  const rewritten = new HTMLRewriter()
    .on('title', {
      element(el) {
        el.setInnerContent(title);
      },
    })
    .on('meta[name="description"]', setContent(meta.description))
    .on('meta[property="og:description"]', setContent(meta.description))
    .on('meta[name="twitter:description"]', setContent(meta.description))
    .on('meta[property="og:title"]', setContent(title))
    .on('meta[name="twitter:title"]', setContent(title))
    .on('meta[name="robots"]', setContent(robotsContent(meta.robots)))
    .on('meta[property="og:url"]', setContent(canonical ?? `${SITE_ORIGIN}/`))
    .on('head', {
      element(el) {
        if (canonical) el.append(`<link rel="canonical" href="${escapeHtml(canonical)}">`, { html: true });
        for (const obj of meta.jsonLd) el.append(jsonLdScript(obj), { html: true });
      },
    })
    .on('#root', {
      element(el) {
        if (app === null) {
          el.setInnerContent(seoBody(meta, url.pathname), { html: true });
        } else {
          el.setAttribute('data-ssr', '');
          el.setInnerContent(app, { html: true });
        }
      },
    })
    .transform(shell);

  const headers = new Headers(rewritten.headers);
  headers.set('Cache-Control', DOCUMENT_CACHE_CONTROL);
  headers.delete('Last-Modified');
  headers.delete('CF-Cache-Status');
  if (etag) headers.set('ETag', etag);
  else headers.delete('ETag');
  return new Response(rewritten.body, { status: meta.status, headers });
}
