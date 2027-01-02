// Charts for our own articles, drawn at build time from a saved copy of the ECB rates.
import { say, type Candle } from './news-view';
export type Daily = [date: string, rate: number][];
type Opt = { weeks: number; W: number; H: number; font: number; events: [string, string][]; levels: [number, string][] };
const monday = (d: string) => { const t = new Date(d); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10); };
const month = (d: string) => new Date(d).toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' });

/** Weekly candles, each with the average of the 50 daily rates up to that week's last day. */
export function weekly(daily: Daily): { c: Candle; avg: number | null }[] {
  const out: { c: Candle; avg: number | null }[] = [];
  daily.forEach(([d, v], i) => {
    const w = monday(d), last = out.at(-1), avg = i >= 49 ? daily.slice(i - 49, i + 1).reduce((a, [, x]) => a + x, 0) / 50 : null;
    if (last?.c[0] === w) { last.c[2] = Math.max(last.c[2], v); last.c[3] = Math.min(last.c[3], v); last.c[4] = v; last.avg = avg; } else out.push({ c: [w, v, v, v, v], avg });
  });
  return out;
}
const bars = (l: Candle[], x: (i: number) => number, y: (v: number) => number, bw: number) => l.map(([, o, h, lo, e], i) => { const up = e >= o, a = y(Math.max(o, e)), b = Math.max(y(Math.min(o, e)), a + 1.5); return `<path class="${up ? 'cu' : 'cf'}" d="M${x(i)} ${y(h)}V${a}M${x(i)} ${b.toFixed(1)}V${y(lo)}M${(x(i) - bw / 2).toFixed(1)} ${a}h${bw}V${b.toFixed(1)}h-${bw}Z"/>`; }).join('');

export function articleChart(pair: string, daily: Daily, { weeks, W, H, font, events, levels }: Opt): string {
  const l = weekly(daily).slice(-weeks), jpy = pair.endsWith('JPY'), L = 4, R = W - font * 5, T = font * 3.6, B = H - font * 2.2;
  const seen = levels.filter(([v]) => v), hi = Math.max(...l.map((k) => Math.max(k.c[2], k.avg ?? 0)), ...seen.map(([v]) => v)), lo = Math.min(...l.map((k) => Math.min(k.c[3], k.avg ?? Infinity)), ...seen.map(([v]) => v)), pad = (hi - lo) * .07;
  const y = (v: number) => +(B - ((v - lo + pad) / (hi - lo + 2 * pad)) * (B - T)).toFixed(1), step = (R - L) / l.length, x = (i: number) => +(L + step * (i + .5)).toFixed(1), base = jpy ? 2 : .02, gap = base * ((hi - lo) / base < 2 ? .5 : (hi - lo) / base > 9 ? 2.5 : 1);
  let s = '';
  for (let n = Math.ceil(lo / gap); n * gap <= hi; n++) s += `<path class="cg" d="M${L} ${y(n * gap)}H${R}"/><text x="${R + 8}" y="${y(n * gap) + font * .33}">${(n * gap).toFixed(jpy ? 0 : 2)}</text>`;
  let edge = -99; l.forEach((k, i) => { if (i && month(k.c[0]) !== month(l[i - 1].c[0]) && i < l.length - 1 && x(i) - edge > font * 3) { edge = x(i); s += `<text x="${x(i)}" y="${H - font * .5}" text-anchor="middle">${month(k.c[0])}</text>`; } });
  for (const [v, t] of seen) { const low = y(v) > (T + B) / 2; s += `<path class="cl" d="M${L} ${y(v)}H${R}"/><text class="ct" x="${L + 4}" y="${low ? y(v) + font * 1.25 : y(v) - font * .5}">${t} ${v.toFixed(jpy ? 2 : 4)}</text>`; }
  // Earlier events sit lower, so no line crosses a label.
  events.forEach(([d, t], n) => { const i = l.findIndex((k) => k.c[0] === monday(d)); if (i < 0) return; const h = font * (1.1 + (events.length - 1 - n) * 1.3); s += `<path class="cd" d="M${x(i)} ${h - font * .7}V${B}"/><text class="ct" x="${x(i) - 6}" y="${h}" text-anchor="end">${t}</text>`; });
  s += `<path class="ca" d="${l.map((k, i) => (k.avg ? `${i && l[i - 1].avg ? 'L' : 'M'}${x(i)} ${y(k.avg)}` : '')).join('')}"/>` + bars(l.map((k) => k.c), x, y, +(step * .64).toFixed(1));
  l.forEach((k, i) => { s += `<rect class="ch" x="${(L + step * i).toFixed(1)}" y="${T}" width="${step.toFixed(1)}" height="${(B - T).toFixed(1)}" data-say="${say(pair, k.c)}"/>`; });
  return `<svg viewBox="0 0 ${W} ${H}" style="--cf:${font}px" role="img" aria-label="${pair}, ${l.length} weekly candles to ${daily.at(-1)![0]}, last rate ${daily.at(-1)![1].toFixed(jpy ? 2 : 4)}">${s}</svg>`;
}

/** What a claimed monthly return would turn $1,000 into. */
export function growthChart(rate: number, months: number, W: number, H: number, font: number): string {
  const v = Array.from({ length: months + 1 }, (_, i) => 1000 * (1 + rate) ** i), top = 35000, L = 4, R = W - font * 5, T = font * 1.5, B = H - font * 2.2, x = (i: number) => +(L + ((R - L) * i) / months).toFixed(1), y = (n: number) => +(B - (n / top) * (B - T)).toFixed(1);
  let s = ''; for (let n = 0; n <= 30000; n += 10000) s += `<path class="cg" d="M${L} ${y(n)}H${R}"/><text x="${R + 8}" y="${y(n) + font * .33}">$${n / 1000}k</text>`;
  for (let m = 12; m <= months; m += 12) s += `<text x="${x(m)}" y="${H - font * .5}" text-anchor="${m === months ? 'end' : 'middle'}">${m / 12} ${W < 500 ? 'yr' : m === 12 ? 'year' : 'years'}</text>`;
  for (const m of [12, 36, months]) s += `<circle class="cp" cx="${x(m)}" cy="${y(v[m])}" r="${font * .35}"/><text class="ct" x="${x(m) - font * .7}" y="${y(v[m]) - font * .7}" text-anchor="end">$${Math.round(v[m]).toLocaleString('en-US')}</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" style="--cf:${font}px" role="img" aria-label="$1,000 growing ${rate * 100}% a month for ${months / 12} years would reach $${Math.round(v[months]).toLocaleString('en-US')}"><path class="cw" d="M${v.map((n, i) => `${x(i)} ${y(n)}`).join('L')}"/>${s}</svg>`;
}

const money = (m: number) => (m >= 1000 ? `$${(m / 1000).toFixed(2)}bn` : `$${Math.round(m)}m`);
/** One row for each amount, in millions of US dollars or as a plain number, with the figure written at the end of the bar. */
export function barChart(list: [string, number][], unit: 'usd' | 'number', W: number, H: number, font: number): string {
  const say = unit === 'usd' ? money : String;
  const top = Math.max(...list.map(([, v]) => v)), L = font * .56 * Math.max(10, ...list.map(([t]) => t.length)), R = W - font * 5.2, row = H / list.length, h = row * .56;
  const s = list.map(([t, v], i) => { const y = row * i + (row - h) / 2, w = Math.max(2, ((R - L) * v) / top), mid = (row * (i + .5) + font * .35).toFixed(1); return `<text x="0" y="${mid}">${t}</text><path class="cn" d="M${L} ${y.toFixed(1)}h${w.toFixed(1)}v${h.toFixed(1)}h-${w.toFixed(1)}Z"/><text class="ct" x="${(L + w + font * .6).toFixed(1)}" y="${mid}">${say(v)}</text>`; }).join('');
  return `<svg viewBox="0 0 ${W} ${H}" style="--cf:${font}px" role="img" aria-label="${list.map(([t, v]) => `${t}: ${say(v)}`).join(', ')}">${s}</svg>`;
}

/** The small picture on an article card. Without rates it shows the article's own figure: its bars, one tile for each thing counted, or the claimed return. */
export function thumb(daily: Daily | null, { growth = .06, count, bars: amounts }: { growth?: number; count?: [number, string]; bars?: [string, number][] } = {}): string {
  const W = 360, H = 170, words = (big: string, small: string) => `<text class="ct" x="12" y="48" style="font-size:42px">${big}</text><text x="13" y="72" style="font-size:18px">${small}</text>`;
  if (!daily && amounts && !count) {
    const top = Math.max(...amounts.map(([, v]) => v)), step = (W - 24) / amounts.length, w = +(step * .66).toFixed(1);
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="cg" d="M0 158H${W}"/><path class="cn" d="${amounts.map(([, v], i) => { const h = Math.max(2, (142 * v) / top).toFixed(1); return `M${(12 + step * i + (step - w) / 2).toFixed(1)} 158v-${h}h${w}v${h}Z`; }).join('')}"/></svg>`;
  }
  if (!daily && count) {
    const cols = Math.max(5, Math.ceil(Math.sqrt(count[0] * 1.25))), cell = Math.min(226 / cols, 154 / Math.ceil(count[0] / cols)), tile = +(cell * .72).toFixed(1);
    const p = Array.from({ length: count[0] }, (_, i) => `M${(126 + (i % cols) * cell).toFixed(1)} ${(8 + Math.floor(i / cols) * cell).toFixed(1)}h${tile}v${tile}h-${tile}Z`);
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="cn" d="${p.join('')}"/>${words(String(count[0]), count[1])}</svg>`;
  }
  if (!daily) {
    const v = (i: number) => (1 + growth) ** (i * 2.4) - 1, p = Array.from({ length: 25 }, (_, i) => `${12 + i * 14} ${(150 - (125 * v(i)) / v(24)).toFixed(1)}`);
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="cg" d="M0 150H${W}"/><path class="cw" d="M${p.join('L')}"/>${words(`${+(growth * 100).toFixed(1)}%`, 'a month')}</svg>`;
  }
  const l = weekly(daily).slice(-26), hi = Math.max(...l.map((k) => Math.max(k.c[2], k.avg ?? 0))), lo = Math.min(...l.map((k) => Math.min(k.c[3], k.avg ?? 9e9))), y = (v: number) => +(H - 16 - ((v - lo) / (hi - lo)) * (H - 32)).toFixed(1), step = (W - 16) / 26, x = (i: number) => +(8 + step * (i + .5)).toFixed(1);
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path class="ca" d="${l.map((k, i) => (k.avg ? `${i && l[i - 1].avg ? 'L' : 'M'}${x(i)} ${y(k.avg)}` : '')).join('')}"/>${bars(l.map((k) => k.c), x, y, 8.6)}</svg>`;
}
