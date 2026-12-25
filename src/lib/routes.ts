/** Every public page on the site, from the files in src/pages. /sitemap.xml and /sitemap/ both read this. */
import fs from 'node:fs';
import path from 'node:path';
import { opinionPaths } from './opinions';
import { findArticle } from './site';

/** A page whose only job is Astro.redirect() is an old URL, not a page. Netlify answers it with a 301. */
function isRedirectOnly(file: string): boolean {
  const full = path.join(process.cwd(), 'src', 'pages', file);
  if (!fs.existsSync(full)) return false;
  const text = fs.readFileSync(full, 'utf8');
  if (!/return\s+Astro\.redirect\(/.test(text)) return false;
  const parts = text.split('---');
  return (parts.length >= 3 ? parts.slice(2).join('---') : '').trim().length === 0;
}

export function pageRoutes(): string[] {
  const modules = import.meta.glob('../pages/**/*.astro');
  const paths = new Set<string>();

  for (const key of Object.keys(modules)) {
    const file = key.replace(/^\.\.\/pages\//, '');
    if (file === '404.astro') continue;
    let route = file.replace(/\.astro$/, '');
    if (route === 'index') {
      paths.add('/');
      continue;
    }
    if (route.includes('[')) continue;
    if (isRedirectOnly(file)) continue;
    if (route.endsWith('/index')) route = route.slice(0, -'/index'.length);
    paths.add(`/${route}/`);
  }

  for (const href of opinionPaths()) paths.add(href);
  // An empty hub is not a page to send crawlers to.
  if (opinionPaths().length === 0) paths.delete('/opinions/');

  return [...paths].sort((a, b) => a.localeCompare(b));
}

/** Pages with no row in articles.json whose name is not just the last part of the address. */
const NAMES: Record<string, string> = {
  '/': 'Home',
  '/ai/': 'A.I.',
  '/ai/agents/': 'Agent tools',
  '/ai/swarms/': 'Agent swarms',
  '/ai/models/deepseek/': 'DeepSeek',
  '/ai/models/openai/': 'OpenAI',
  '/ai/models/typesafe/': 'TypeSafe',
  '/ai/models/xai/': 'xAI',
  '/ai/models/xai/models/': 'Grok models',
  '/ai/models/open-weight/': 'Open-weight models',
  '/ai/models/archive/': 'Older models',
  '/map/': 'Concept map',
  '/sitemap/': 'Site map',
};

export function routeName(route: string): string {
  const named = NAMES[route] ?? findArticle(route)?.title;
  // Page titles carry their section ("Cooling - Hardware"). The group heading already says it.
  if (named) return named.replace(/( - (Meta|Hardware|A\.I\.))+$/, '').replace(/\.$/, (dot) => (named === 'A.I.' ? dot : ''));
  const last = route.split('/').filter(Boolean).pop() ?? '';
  const words = last.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}
