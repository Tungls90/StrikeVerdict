// Shared by the build and the browser, so saved and live news look the same.
export type Item = { title: string; url: string; date: string; source: string; pair?: string; group?: string };
/** Monday of the week, then open, high, low, close. */
export type Candle = [string, number, number, number, number];
export type Feed = { checked: string; groups: Record<string, Item[]>; charts: Record<string, Candle[]> };

const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d).toLocaleDateString('en-GB', { timeZone: 'UTC', ...o });
export const day = (d: string) => fmt(d, { day: 'numeric', month: 'short', year: 'numeric' });
const short = (d: string) => fmt(d, { day: 'numeric', month: 'short' });
export const kind = (title: string) => (/fraud|ponzi|scheme|scam/i.test(title) ? 'fraud' : /charge|sue|court|penalt|sanction|\bban\b/i.test(title) ? 'court' : 'rule');

export const label = (i: Item) => (i.group === 'rates' ? 'Interest rates' : { fraud: 'Fraud', court: 'Court or penalty', rule: 'Rules' }[kind(i.title)]);
/** Stories by month, newest first. */
export const months = (items: Item[]) => { const m = new Map<string, Item[]>(); for (const i of items) { const k = fmt(i.date, { month: 'long', year: 'numeric' }); m.set(k, [...(m.get(k) ?? []), i]); } return [...m]; };

const places = (pair: string) => (pair.endsWith('JPY') ? 2 : 4);
export const last = (pair: string, c: Candle[]) => c.at(-1)![4].toFixed(places(pair));
export const say = (pair: string, [w, ...v]: Candle) => { const [o, h, l, c] = v.map((x) => x.toFixed(places(pair))); return `Week of ${short(w)}: open ${o}, high ${h}, low ${l}, close ${c}`; };

/** Candles as SVG text. Rising weeks are hollow and falling weeks are solid, so colour is never the only sign. */
export function chart(pair: string, all: Candle[], decided: string): string {
  const c = all.filter((k) => /^\d{4}-\d\d-\d\d$/.test(k[0]) && k.slice(1).every((n) => Number.isFinite(n))), W = 360, H = 210, L = 4, R = 306, T = 30, B = 184;
  const hi = Math.max(...c.map((k) => k[2])), lo = Math.min(...c.map((k) => k[3])), pad = (hi - lo) * .06 || 1, p = pair.endsWith('JPY') ? 1 : 2;
  const y = (v: number) => +(B - ((v - lo + pad) / (hi - lo + 2 * pad)) * (B - T)).toFixed(1), step = (R - L) / c.length, x = (i: number) => +(L + step * (i + .5)).toFixed(1), bw = +(step * .66).toFixed(1);
  const gap = [.5, 1, 2, 5, 10, 20, 50, 100, 200].map((n) => n / 10 ** p).find((g) => (hi - lo) / g <= 4) ?? hi - lo;
  let s = '';
  for (let v = Math.ceil(lo / gap) * gap; v <= hi; v += gap) s += `<path class="cg" d="M${L} ${y(v)}H${R}"/><text x="${R + 8}" y="${y(v) + 4}">${v.toFixed(gap >= 1 ? 0 : gap * 10 ** p < 1 ? p + 1 : p)}</text>`;
  c.forEach((k, i) => { const m = k[0].slice(5, 7); if (i && m !== c[i - 1][0].slice(5, 7) && i < c.length - 1) s += `<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${fmt(k[0], { month: 'short' })}</text>`; });
  const at = c.findLastIndex((k) => k[0] <= decided.slice(0, 10));
  if (at >= 0) { const far = at > c.length / 2; s += `<path class="cd" d="M${x(at)} 20V${B}"/><text class="ct" x="${far ? x(at) + 6 : x(at) - 6}" y="13" text-anchor="${far ? 'end' : 'start'}">Decision ${short(decided)}</text>`; }
  c.forEach(([, o, h, l, e], i) => { const up = e >= o, a = y(Math.max(o, e)), b = Math.max(y(Math.min(o, e)), a + 1.5); s += `<path class="${up ? 'cu' : 'cf'}" d="M${x(i)} ${y(h)}V${a}M${x(i)} ${b.toFixed(1)}V${y(l)}M${(x(i) - bw / 2).toFixed(1)} ${a}h${bw}V${b.toFixed(1)}h-${bw}Z"/>`; });
  c.forEach((k, i) => { s += `<rect class="ch" x="${(L + step * i).toFixed(1)}" y="${T - 8}" width="${step.toFixed(1)}" height="${B - T + 14}" data-say="${say(pair, k)}"/>`; });
  return `<svg viewBox="0 0 ${W} ${H}" tabindex="0" role="group" aria-label="${pair} weekly candles, ${c.length} weeks. Use the left and right arrow keys to read each week.">${s}</svg>`;
}
