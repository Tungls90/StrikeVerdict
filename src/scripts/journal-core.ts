/* Journal rules with no page code, so they can be tested on their own. */
export type Result = 'win' | 'loss' | 'tie';
export type Trade = { id: string; account: 'demo' | 'real'; date: string; broker: string; asset: string; expiry: string; stake: number; payout: number; result: Result; note: string };
const FIELDS = ['id', 'account', 'date', 'broker', 'asset', 'expiry', 'stake', 'payout', 'result', 'note'] as const;
export const EXPIRIES = ['Under 1 minute', '1 to 5 minutes', '6 to 60 minutes', 'Over 1 hour', '1 day or more'];
export const profit = (t: Trade) => (t.result === 'win' ? t.stake * t.payout / 100 : t.result === 'loss' ? -t.stake : 0);
export const sorted = (l: Trade[]) => l.map((t, i) => [t, i] as const).sort((a, b) => a[0].date.localeCompare(b[0].date) || a[1] - b[1]).map(([t]) => t);

/** Returns a clean trade, or null when a value makes no sense. Used for the form, stored data and imported files. */
export function parse(r: Record<string, unknown>): Trade | null {
  const s = (k: string, n: number) => String(r[k] ?? '').trim().slice(0, n), num = (k: string) => (s(k, 30) === '' ? NaN : Number(s(k, 30)));
  const date = s('date', 10), d = new Date(date + 'T00:00:00Z'), stake = num('stake'), payout = num('payout');
  const account = s('account', 9).toLowerCase(), result = s('result', 9).toLowerCase(), expiry = s('expiry', 40), broker = s('broker', 60), asset = s('asset', 60);
  if (!/^\d{4}-\d\d-\d\d$/.test(date) || isNaN(+d) || d.toISOString().slice(0, 10) !== date) return null;
  if (!(stake > 0 && stake <= 1e6) || !(payout > 0 && payout <= 1000) || !['demo', 'real'].includes(account) || !['win', 'loss', 'tie'].includes(result) || !EXPIRIES.includes(expiry) || !broker || !asset) return null;
  return { id: s('id', 40) || crypto.randomUUID(), account: account as Trade['account'], date, broker, asset, expiry, stake, payout, result: result as Result, note: s('note', 300) };
}

export function stats(list: Trade[]) {
  const l = sorted(list), done = l.filter((t) => t.result !== 'tie'), n = done.length, wins = done.filter((t) => t.result === 'win').length;
  let sum = 0; const curve = l.map((t) => (sum += profit(t)));
  const rate = n ? wins / n : 0, avgPay = n ? done.reduce((a, t) => a + t.payout, 0) / n : 0, need = n ? 100 / (100 + avgPay) : 0;
  // Wilson 95% interval: the range of true win rates that fits this many trades
  const z = 1.96, k = 1 + z * z / (n || 1), mid = (rate + z * z / (2 * (n || 1))) / k, half = z / k * Math.sqrt(rate * (1 - rate) / (n || 1) + z * z / (4 * (n || 1) ** 2));
  const low = n ? Math.max(0, mid - half) : 0, high = n ? Math.min(1, mid + half) : 1;
  let losses = 0, raised = 0, run = 0, worst = 0;
  l.forEach((t, i) => { if (t.result === 'loss') { worst = Math.max(worst, ++run); if (l[i + 1]) { losses++; if (l[i + 1].stake > t.stake * 1.2) raised++; } } else if (t.result === 'win') run = 0; });
  return { total: l.length, n, wins, rate, need, net: sum, staked: l.reduce((a, t) => a + t.stake, 0), curve, low, high, worst, losses, raised, state: !n ? 'none' : low > need ? 'ahead' : high < need ? 'behind' : 'unclear' } as const;
}

export function groups(list: Trade[], by: 'broker' | 'asset' | 'expiry') {
  const m = new Map<string, Trade[]>(); list.forEach((t) => { const k = t[by].toLowerCase(); m.set(k, [...(m.get(k) ?? []), t]); });
  return [...m.values()].map((v) => ({ name: v[0][by], ...stats(v) })).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

// A leading apostrophe stops spreadsheets from running a typed note as a formula. It is taken off again on import.
const cell = (v: unknown) => { let s = String(v); if (typeof v === 'string' && /^'*[=+\-@\t\r]/.test(s)) s = "'" + s; return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
export const toCsv = (l: Trade[]) => '\ufeff' + [FIELDS.join(','), ...sorted(l).map((t) => FIELDS.map((f) => cell(t[f])).join(','))].join('\r\n') + '\r\n';
export function fromCsv(text: string): { trades: Trade[]; skipped: number } | null {
  const rows: string[][] = [[]]; let cur = '', q = false; const s = text.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '"' && s[i + 1] === '"') { cur += c; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { rows.at(-1)!.push(cur); cur = ''; }
    else if (c === '\n') { rows.at(-1)!.push(cur); cur = ''; rows.push([]); } else if (c !== '\r') cur += c;
  }
  rows.at(-1)!.push(cur);
  const head = rows.shift()!.map((h) => h.trim().toLowerCase()); if (!FIELDS.slice(1, 9).every((f) => head.includes(f))) return null;
  let skipped = 0; const trades: Trade[] = [];
  rows.filter((r) => r.some((c) => c.trim())).forEach((r) => { const t = parse(Object.fromEntries(head.map((h, i) => [h, (r[i] ?? '').replace(/^'(?='*[=+\-@\t\r])/, '')]))); if (t) trades.push(t); else skipped++; });
  return { trades, skipped };
}
