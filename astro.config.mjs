import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
export default defineConfig({
  site: 'https://strikeverdict.com',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (p) => !/\/(admin|restricted)\//.test(p) })],
});
