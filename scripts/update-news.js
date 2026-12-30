// npm run news: refreshes the saved headlines that the homepage shows before, or without, a live answer.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { News } from '../server/news.js';

const file = new URL('../src/data/news.json', import.meta.url);
const news = new News(existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { checked: null, groups: {} });
if (!(await news.refresh())) { console.error('No source answered. The saved headlines were not changed.'); process.exit(1); }
writeFileSync(file, JSON.stringify(news.current(), null, 2) + '\n');
