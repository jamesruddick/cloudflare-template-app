import type { Plugin } from 'vite';
import { ENTRY_POINTS, SITE_ORIGIN } from './src/shared/seo.ts';

export function stripHtmlComments(): Plugin {
  return {
    name: 'strip-html-comments',
    transformIndexHtml: {
      order: 'post',
      handler: html => html.replace(/^[ \t]*<!--[\s\S]*?-->[ \t]*\r?\n/gm, '').replace(/<!--[\s\S]*?-->/g, ''),
    },
  };
}

export function generateSitemap(): Plugin {
  return {
    name: 'generate-sitemap',
    applyToEnvironment: environment => environment.name === 'client',
    generateBundle() {
      const urls = ENTRY_POINTS.map(entry => `  <url><loc>${SITE_ORIGIN}${entry.href}</loc></url>`).join('\n');
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<!-- Generated from ENTRY_POINTS in src/shared/seo.ts by generateSitemap() - do not edit. -->',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          urls,
          '</urlset>',
          '',
        ].join('\n'),
      });
    },
  };
}
