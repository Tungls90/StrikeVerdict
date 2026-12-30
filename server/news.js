import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

// Headlines from official RSS feeds. Only the title, date and link are kept, and every link goes to the publisher.
const HOUR = 36e5, MAX_AGE = 180 * 24 * HOUR, MAX_BYTES = 2e6;
/** keep: titles that matter to a trader. perSource stops one bank from filling a list. */
export const SOURCES = [
  { id: 'cftc-cases', name: 'CFTC, United States', group: 'rules', host: 'cftc.gov', url: 'https://www.cftc.gov/RSS/RSSENF/rssenf.xml', keep: /fraud|forex|\bFX\b|binary|options|unregistered|ponzi|scheme|digital asset|crypto/i },
  { id: 'cftc-general', name: 'CFTC, United States', group: 'rules', host: 'cftc.gov', url: 'https://www.cftc.gov/RSS/RSSGP/rssgp.xml', keep: /fraud|binary|retail|event.contract|forex|scam/i },
  { id: 'esma', name: 'ESMA, European Union', group: 'rules', host: 'esma.europa.eu', url: 'https://www.esma.europa.eu/rss.xml', keep: /binary|retail|\bCFDs?\b|warn|fraud|scam|investor protection|finfluencer/i },
  { id: 'fed', name: 'Federal Reserve, United States', group: 'rates', pair: 'USD/JPY', host: 'federalreserve.gov', url: 'https://www.federalreserve.gov/feeds/press_monetary.xml', keep: /issues FOMC statement/i },
  { id: 'ecb', name: 'European Central Bank', group: 'rates', pair: 'EUR/USD', host: 'ecb.europa.eu', url: 'https://www.ecb.europa.eu/rss/press.html', keep: /^monetary policy decisions?$/i },
  { id: 'boe', name: 'Bank of England', group: 'rates', pair: 'GBP/USD', host: 'bankofengland.co.uk', url: 'https://www.bankofengland.co.uk/rss/news', keep: /^bank rate\b/i },
];
const KEEP = 1000; // stories in the archive
const LIMIT = { rules: { total: 4, perSource: 4 }, rates: { total: 3, perSource: 1 } };

const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const point = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
const decode = (s) => s.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? point(parseInt(h, 16)) : d ? point(+d) : named[n] ?? m));
const field = (x, tag) => decode((x.match(new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`, 'i'))?.[1] ?? '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'));

/** Reads one feed. Entries without a usable date, or that link anywhere but the publisher's own site, are left out. */
export function parseFeed(xml, src, now = Date.now()) {
  return [...xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)].flatMap(([x]) => {
    const title = decode(field(x, 'title')).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 240);
    // ESMA has no pubDate; its date sits in the description.
    const at = Date.parse((field(x, 'pubDate') || field(x, 'description').match(/datetime="([^"]+)"/)?.[1] || '').trim());
    let url; try { url = new URL(field(x, 'link').trim()); } catch { return []; }
    if (!title || !Number.isFinite(at) || at > now + 24 * HOUR || now - at > MAX_AGE) return [];
    if (url.protocol !== 'https:' || !(url.hostname === src.host || url.hostname.endsWith('.' + src.host))) return [];
    if (!src.keep.test(title)) return [];
    return [{ title, url: url.href, date: new Date(at).toISOString(), source: src.name, group: src.group, ...(src.pair && { pair: src.pair }) }];
  });
}

export function pick(items) {
  const out = {};
  for (const [group, { total, perSource }] of Object.entries(LIMIT)) {
    const seen = new Set(), count = {};
    out[group] = items.filter((i) => i.group === group).sort((a, b) => b.date.localeCompare(a.date))
      .filter((i) => !seen.has(i.url) && seen.add(i.url) && (count[i.source] = (count[i.source] ?? 0) + 1) <= perSource)
      .slice(0, total).map(({ group: _, ...i }) => i);
  }
  return out;
}

// The ECB lets anyone reuse its daily reference rates if it is named as the source and changes are stated. The News section does both.
const RATES = 'https://data-api.ecb.europa.eu/service/data/EXR/D.USD+GBP+JPY.EUR.SP00.A?format=csvdata&detail=dataonly&startPeriod=', WEEKS = 26;

/** Turns daily euro rates into weekly candles: [Monday, open, high, low, close]. */
export function candles(csv) {
  const days = new Map(), weeks = { 'EUR/USD': new Map(), 'GBP/USD': new Map(), 'USD/JPY': new Map() };
  const [head, ...lines] = csv.trim().split(/\r?\n/).map((l) => l.split(',')), [cur, at, val] = ['CURRENCY', 'TIME_PERIOD', 'OBS_VALUE'].map((n) => head.indexOf(n));
  for (const l of lines) if (/^\d{4}-\d\d-\d\d$/.test(l[at]) && +l[val] > 0) days.set(l[at], { ...days.get(l[at]), [l[cur]]: +l[val] });
  for (const [d, { USD, GBP, JPY }] of [...days].sort(([a], [b]) => a.localeCompare(b))) {
    if (!USD || !GBP || !JPY) continue;
    const t = new Date(d); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); const week = t.toISOString().slice(0, 10);
    for (const [pair, raw] of [['EUR/USD', USD], ['GBP/USD', USD / GBP], ['USD/JPY', JPY / USD]]) {
      const v = +raw.toFixed(pair === 'USD/JPY' ? 2 : 4), k = weeks[pair].get(week);
      if (k) { k[2] = Math.max(k[2], v); k[3] = Math.min(k[3], v); k[4] = v; } else weeks[pair].set(week, [week, v, v, v, v]);
    }
  }
  const out = Object.fromEntries(Object.entries(weeks).map(([p, m]) => [p, [...m.values()].slice(-WEEKS)]));
  if (Object.values(out).some((l) => l.length < 4)) throw new Error('too few rates');
  return out;
}

async function text(url, accept, get) {
  const r = await get(url, { signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RSSReader/1.0)', Accept: accept } });
  if (!r.ok) throw new Error(`status ${r.status}`);
  return r.text();
}
async function load(src, get) {
  const xml = await text(src.url, 'application/rss+xml, application/xml, text/xml', get);
  if (xml.length > MAX_BYTES || !/<rss[\s>]/i.test(xml)) throw new Error('not an RSS feed');
  return parseFeed(xml, src);
}

/** Starts from the saved copy. When a source fails, its last headlines stay. Every story seen also joins the archive, which is kept in `file`. */
export class News {
  constructor(saved, get = fetch, { archive = [], file = null } = {}) {
    this.get = get; this.checked = saved.checked; this.charts = saved.charts ?? {};
    this.saved = Object.entries(saved.groups).flatMap(([group, l]) => l.map((i) => ({ ...i, group })));
    this.by = new Map(); this.file = file; this.all = new Map();
    let kept = [];
    if (file) try { kept = JSON.parse(readFileSync(file, 'utf8')); if (!Array.isArray(kept)) throw new Error('not a list'); } catch (e) { kept = []; if (e.code !== 'ENOENT') console.warn(`News: could not read ${file}: ${e.message}`); }
    this.remember([...archive, ...this.saved, ...kept]);
  }
  /** Adds stories by address, so a corrected headline replaces the old one. Returns true when something changed. */
  remember(items) {
    const before = JSON.stringify(this.archive());
    for (const i of items) if (i?.url && i.title && i.date) this.all.set(i.url, i);
    this.all = new Map(this.archive().slice(0, KEEP).map((i) => [i.url, i]));
    return JSON.stringify(this.archive()) !== before;
  }
  archive() { return [...this.all.values()].sort((a, b) => b.date.localeCompare(a.date) || a.url.localeCompare(b.url)); }
  /** Writes a copy first and then swaps it in, so a crash cannot leave half a file. */
  save() {
    if (!this.file) return;
    try { mkdirSync(dirname(this.file), { recursive: true, mode: 0o700 }); writeFileSync(this.file + '.tmp', JSON.stringify(this.archive())); renameSync(this.file + '.tmp', this.file); }
    catch (e) { console.warn(`News: could not save the archive: ${e.message}`); }
  }
  async refresh() {
    // One week extra, so that the first candle shown is a full week.
    const prices = text(RATES + new Date(Date.now() - (WEEKS + 1) * 7 * 24 * HOUR).toISOString().slice(0, 10), 'text/csv', this.get)
      .then((csv) => { this.charts = candles(csv); }).catch((e) => console.warn(`News: prices failed: ${e.message}`));
    const done = await Promise.allSettled(SOURCES.map((s) => load(s, this.get)));
    done.forEach((r, i) => { if (r.status === 'fulfilled') this.by.set(SOURCES[i].id, r.value); else console.warn(`News: ${SOURCES[i].id} failed: ${r.reason?.message}`); });
    await prices;
    if (this.remember([...this.by.values()].flat())) this.save();
    const ok = done.filter((r) => r.status === 'fulfilled').length;
    if (ok) this.checked = new Date().toISOString();
    return ok;
  }
  start() { const go = () => this.refresh().catch((e) => console.error('News:', e)); go(); this.timer = setInterval(go, HOUR); this.timer.unref(); return this; }
  current() {
    const missing = new Set(SOURCES.filter((s) => !this.by.has(s.id)).map((s) => s.name));
    return { checked: this.checked, groups: pick([...[...this.by.values()].flat(), ...this.saved.filter((i) => missing.has(i.source))]), charts: this.charts };
  }
}
