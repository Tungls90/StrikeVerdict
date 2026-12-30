// npm run news: refreshes the saved headlines and the saved archive that the pages show before, or without, a live answer.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { News } from '../server/news.js';

const file = new URL('../src/data/news.json', import.meta.url), old = new URL('../src/data/news-archive.json', import.meta.url);
const read = (f, or) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : or);
const news = new News(read(file, { checked: null, groups: {} }), fetch, { archive: read(old, []) });
if (!(await news.refresh())) { console.error('No source answered. The saved headlines were not changed.'); process.exit(1); }
writeFileSync(file, JSON.stringify(news.current(), null, 2) + '\n');
writeFileSync(old, JSON.stringify(news.archive(), null, 2) + '\n');
