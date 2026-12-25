import type { APIRoute } from 'astro';
import { articles } from '../lib/site';
import { pageRoutes } from '../lib/routes';

export const prerender = true;

const site = 'https://rycode.dev';

export const GET: APIRoute = () => {
  const dates = new Map(articles.map((article) => [article.href, article.date]));
  const urls = pageRoutes()
    .map((route) => {
      const lastmod = dates.get(route);
      const mod = lastmod ? `<lastmod>${lastmod}</lastmod>` : '';
      return `<url><loc>${site}${route}</loc>${mod}</url>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
    },
  });
};
