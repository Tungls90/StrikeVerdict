import { getCollection } from 'astro:content'; import type { Daily } from '../scripts/article-chart';
const files = import.meta.glob<Record<string, Daily>>('./rates/*.json', { eager: true, import: 'default' });
/** Newest first. On the same day the article with the higher `order` is the newer one. */
export const articles = async () => (await getCollection('news')).sort((a, b) => b.data.date.localeCompare(a.data.date) || b.data.order - a.data.order);
/** The rates saved with an article. A missing file stops the build. */
export const ratesFor = (d: { pair?: string; rates?: string }): Daily | null => { if (!d.pair) return null; const r = files[`./rates/${d.rates}.json`]?.[d.pair]; if (!r) throw new Error(`No saved rates ${d.rates} for ${d.pair}`); return r; };
