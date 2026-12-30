// npm run rates: saves today's ECB reference rates for a new article, so its chart never changes after publishing. Prints the figures to quote.
import { mkdirSync, writeFileSync } from 'node:fs';
const from = new Date(); from.setUTCDate(from.getUTCDate() - 460);
const r = await fetch(`https://data-api.ecb.europa.eu/service/data/EXR/D.USD+GBP+JPY+AUD+CAD+CHF.EUR.SP00.A?format=csvdata&detail=dataonly&startPeriod=${from.toISOString().slice(0, 10)}`, { signal: AbortSignal.timeout(20000) });
if (!r.ok) throw new Error(`ECB answered ${r.status}`);
const [head, ...rows] = (await r.text()).trim().split(/\r?\n/).map((l) => l.split(',')), [c, t, v] = ['CURRENCY', 'TIME_PERIOD', 'OBS_VALUE'].map((n) => head.indexOf(n)), days = {};
for (const x of rows) if (+x[v] > 0) (days[x[t]] ??= {})[x[c]] = +x[v];
const full = Object.entries(days).filter(([, d]) => ['USD', 'GBP', 'JPY', 'AUD', 'CAD', 'CHF'].every((k) => d[k])).sort(([a], [b]) => a.localeCompare(b));
// The ECB gives every currency per euro, so a pair is the second currency divided by the first. Keep this list equal to `pair` in src/content.config.ts.
const pairs = ['EUR/USD', 'GBP/USD', 'USD/JPY', 'AUD/USD', 'USD/CAD', 'USD/CHF', 'EUR/GBP', 'EUR/JPY', 'GBP/JPY'];
const out = Object.fromEntries(pairs.map((p) => { const [a, b] = p.split('/'); return [p, full.map(([d, x]) => [d, +(x[b] / (a === 'EUR' ? 1 : x[a])).toFixed(b === 'JPY' ? 2 : 4)])]; }));
const last = full.at(-1)[0], dir = new URL('../src/data/rates/', import.meta.url);
mkdirSync(dir, { recursive: true });
writeFileSync(new URL(`${last}.json`, dir), `{\n${Object.entries(out).map(([p, l]) => `  "${p}": ${JSON.stringify(l)}`).join(',\n')}\n}\n`);
console.log(`Saved src/data/rates/${last}.json`);
for (const [p, l] of Object.entries(out)) {
  const y = l.filter(([d]) => d.slice(0, 4) === last.slice(0, 4)), s = [...y].sort((a, b) => a[1] - b[1]), n = l.at(-1)[1], avg = l.slice(-50).reduce((a, [, x]) => a + x, 0) / 50;
  console.log(p, { last: n, yearStart: y[0], low: s[0], high: s.at(-1), change: ((n / y[0][1] - 1) * 100).toFixed(1) + '%', fromHigh: ((n / s.at(-1)[1] - 1) * 100).toFixed(1) + '%', average50: +avg.toFixed(4), recent: l.slice(-6).map(([d, x]) => d.slice(5) + ' ' + x).join(', ') });
}
