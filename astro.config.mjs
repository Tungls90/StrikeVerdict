import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
const checked = readFileSync('src/data/site.ts', 'utf8').match(/checked: '(\d{4}-\d\d-\d\d)'/)[1];
/** Dates for search engines, only where the site records one: an article's own date, or the day the broker facts were checked. */
const lastmod = (path) => {
  const news = path.match(/^\/news\/([^/]+)\/$/);
  if (news) return readFileSync(`src/content/news/${news[1]}.md`, 'utf8').match(/^date: *["']?(\d{4}-\d\d-\d\d)/m)?.[1];
  return /^\/(reviews|brokers|compare)\//.test(path) ? checked : undefined;
};
export default defineConfig({
  site: 'https://strikeverdict.com',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (p) => !/\/(admin|app|restricted)\//.test(p), serialize: (i) => { const d = lastmod(new URL(i.url).pathname); return d ? { ...i, lastmod: d } : i; } })],
});
