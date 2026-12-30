import { articles } from '../data/articles'; import { site } from '../data/site';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET = async () => {
  const items = (await articles()).slice(0, 30).map((a) => { const u = `${site.url}/news/${a.id}/`; return `<item><title>${esc(a.data.title)}</title><link>${u}</link><guid>${u}</guid><pubDate>${new Date(a.data.date).toUTCString()}</pubDate><description>${esc(a.data.description)}</description></item>`; });
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${site.name} news</title><link>${site.url}/news/</link><atom:link href="${site.url}/rss.xml" rel="self" type="application/rss+xml"/><description>Market charts and fraud warnings for binary options traders</description><language>en</language>${items.join('')}</channel></rss>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
