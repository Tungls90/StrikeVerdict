import assert from 'node:assert/strict';
import { test } from 'node:test';
import { candles, News, parseFeed, pick, SOURCES } from '../server/news.js';

const now = Date.parse('2026-12-30T00:00:00Z'), src = SOURCES.find((s) => s.id === 'cftc-cases');
const item = (o = {}) => { const v = { title: 'CFTC charges forex fraud', link: 'https://www.cftc.gov/a', extra: '<pubDate>Tue, 22 Dec 2026 18:19:13 +0000</pubDate>', ...o }; return `<item><title>${v.title}</title><link>${v.link}</link>${v.extra}</item>`; };
const parse = (...x) => parseFeed(`<rss>${x.join('')}</rss>`, src, now);

test('reads plain, escaped and CDATA entries', () => {
  assert.equal(parse(item())[0].date, '2026-12-22T18:19:13.000Z');
  assert.equal(parse(item({ title: '<![CDATA[ Fraud &amp; more ]]>', link: '<![CDATA[https://www.cftc.gov/b]]>' }))[0].title, 'Fraud & more');
  assert.equal(parse(item({ extra: '<description>&lt;time datetime="2026-12-23T10:39:51+01:00"&gt;</description>' }))[0].date, '2026-12-23T09:39:51.000Z');
});
test('leaves out foreign links, bad dates, old and off-topic entries', () => {
  for (const o of [{ link: 'https://evil.test/' }, { link: 'https://notcftc.gov/' }, { link: 'javascript:alert(1)' }, { link: 'http://www.cftc.gov/a' }, { extra: '' }, { extra: '<pubDate>1 Jan 2020</pubDate>' }, { extra: '<pubDate>1 Jan 2030</pubDate>' }, { title: 'Staff picnic' }, { title: '' }]) assert.equal(parse(item(o)).length, 0, JSON.stringify(o));
  assert.doesNotThrow(() => parse(item({ title: 'fraud &#99999999;' })));
});
test('newest first, one per central bank', () => {
  const r = [1, 2, 3, 3].map((n) => ({ title: 't', url: 'u' + n, date: `2026-12-0${n}`, source: 'Fed', group: 'rates' }));
  assert.deepEqual(pick(r).rates.map((i) => i.url), ['u3']);
});
test('saved headlines stay when every source fails', async () => {
  const old = { title: 'Saved', url: 'https://www.cftc.gov/s', date: '2026-12-01T00:00:00.000Z', source: src.name }, saved = { checked: 'x', groups: { rules: [old], rates: [] }, charts: {} };
  const n = new News(saved, async () => new Response('Just a moment...', { status: 403 }));
  assert.equal(await n.refresh(), 0); assert.deepEqual(n.current(), saved);
});
test('weekly candles from daily rates', () => {
  const rows = ['2026-11-30', '2026-12-01', '2026-12-04', '2026-12-07', '2026-12-14', '2026-12-21'].flatMap((d, i) => [['USD', [1.1, 1.2, 1.15, 1, 1, 1][i]], ['GBP', .8], ['JPY', 165]].map(([c, v]) => `k,${c},${d},${v}`));
  const c = candles(['KEY,CURRENCY,TIME_PERIOD,OBS_VALUE', ...rows].join('\n'));
  assert.deepEqual(c['EUR/USD'][0], ['2026-11-30', 1.1, 1.2, 1.1, 1.15]); assert.deepEqual(c['GBP/USD'][1], ['2026-12-07', 1.25, 1.25, 1.25, 1.25]); assert.equal(c['USD/JPY'][0][1], 150); assert.equal(c['EUR/USD'].length, 4);
  assert.throws(() => candles('<html>'));
});
