#!/usr/bin/env node
/**
 * Generates public/sitemap.xml and public/robots.txt from the implemented game slugs.
 * Only implemented games are listed: unsupported SEO pages must never be generated.
 *
 * Usage: VITE_SITE_URL=https://example.com node scripts/generate-sitemap.mjs
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..');
const siteUrl = (process.env.VITE_SITE_URL || 'https://axies.example').replace(/\/+$/, '');
const productionIndex = process.env.VITE_SITE_ENV === 'production';

const { slugs } = JSON.parse(readFileSync(resolve(here, 'game-slugs.json'), 'utf8'));
if (!Array.isArray(slugs) || slugs.length === 0) {
  throw new Error('game-slugs.json is empty');
}

const staticPaths = [
  '/',
  '/explore',
  '/leaderboards',
  '/statistics',
  '/profile',
  '/favorites',
  '/settings',
  '/help',
  '/about',
];

const today = new Date().toISOString().slice(0, 10);
const urls = [...staticPaths, ...slugs.map((slug) => `/games/${slug}`)]
  .map(
    (path) =>
      `  <url>\n    <loc>${siteUrl}${path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${path === '/' ? 'weekly' : 'monthly'}</changefreq>\n  </url>`,
  )
  .join('\n');

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

const robots = productionIndex
  ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
  : `User-agent: *\nDisallow: /\n\n# Preview/staging build: indexing is intentionally disabled.\n`;

const publicDir = resolve(root, 'public');
mkdirSync(publicDir, { recursive: true });
writeFileSync(resolve(publicDir, 'sitemap.xml'), sitemap, 'utf8');
writeFileSync(resolve(publicDir, 'robots.txt'), robots, 'utf8');
console.log(
  `[sitemap] wrote ${slugs.length + staticPaths.length} URLs for ${siteUrl} (indexing ${productionIndex ? 'enabled' : 'disabled'})`,
);
