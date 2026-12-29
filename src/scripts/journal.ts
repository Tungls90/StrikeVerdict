import { fromCsv, groups, parse, profit, sorted, stats, toCsv, type Trade } from './journal-core';
const $ = <T extends HTMLElement = HTMLElement>(i: string) => document.getElementById(i) as T, KEY = 'sv-journal';
const usd = (n: number, sign = false) => (n < -0.004 ? '−' : sign && n > 0.004 ? '+' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (n: number) => (n * 100).toFixed(1) + '%', plural = (n: number, w: string) => `${n.toLocaleString('en-US')} ${w}${n === 1 ? '' : 's'}`;
const form = $<HTMLFormElement>('j-form'), svg = document.getElementById('j-svg') as unknown as SVGSVGElement;
let saved: Trade[] = [], acc: Trade['account'] = 'demo', by: 'broker' | 'asset' | 'expiry' = 'broker', example: Trade[] | null = null, all = false, undo: Trade | null = null;

function read() { try { const j = JSON.parse(localStorage.getItem(KEY) ?? '[]'); saved = Array.isArray(j) ? j.map((r) => parse(r ?? {})).filter((t): t is Trade => !!t) : []; } catch { saved = []; } }
/** Saves the new list first, so the page never shows a trade that was not stored. */
function write(next: Trade[]) { try { localStorage.setItem(KEY, JSON.stringify(next)); saved = next; return true; } catch { say('Your browser would not save that. Private windows and full storage can cause this.', true); return false; } }
function say(t: string, bad = false, act?: [string, () => void]) {
  const m = $('j-msg'); m.textContent = t; m.hidden = !t; m.classList.toggle('bad', bad);
  if (act) { const b = document.createElement('button'); b.type = 'button'; b.className = 'linkish'; b.textContent = act[0]; b.addEventListener('click', act[1]); m.append(' ', b); }
}
const row = (cells: (string | Node)[], head = false) => { const r = document.createElement('tr'); cells.forEach((c, i) => { const d = document.createElement(head && !i ? 'th' : 'td'); if (head && !i) d.setAttribute('scope', 'row'); d.append(c); r.append(d); }); return r; };
const money = (n: number) => { const s = document.createElement('span'); s.className = n > 0 ? 'pos' : n < 0 ? 'neg' : ''; s.textContent = usd(n, true); return s; };

function draw(list: Trade[], curve: number[]) {
  const v = [0, ...curve], lo = Math.min(...v), hi = Math.max(...v), span = hi - lo || 1, x = (i: number) => 6 + i / (v.length - 1) * 588, y = (n: number) => 188 - (n - lo) / span * 176;
  const el = (t: string, a: Record<string, string | number>) => { const e = document.createElementNS('http://www.w3.org/2000/svg', t); Object.entries(a).forEach(([k, z]) => e.setAttribute(k, String(z))); return e; };
  const cross = el('line', { class: 'jx', y1: 0, y2: 200, x1: -9, x2: -9 }), end = v.at(-1)!;
  svg.replaceChildren(el('line', { class: 'jz', x1: 0, x2: 600, y1: y(0), y2: y(0) }), el('path', { class: 'jl', d: v.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join('') }), cross);
  svg.setAttribute('aria-label', `Running result over ${plural(curve.length, 'trade')}. It ends at ${usd(end, true)}, with a low of ${usd(lo, true)} and a high of ${usd(hi, true)}.`);
  const rest = `The dashed line is your starting point. Lowest ${usd(lo, true)}, highest ${usd(hi, true)}.`; $('j-cap').textContent = rest;
  svg.onpointermove = (e) => { const r = svg.getBoundingClientRect(), i = Math.max(1, Math.min(curve.length, Math.round(((e.clientX - r.left) / r.width * 600 - 6) / 588 * (v.length - 1)))), t = list[i - 1]; cross.setAttribute('x1', String(x(i))); cross.setAttribute('x2', String(x(i))); $('j-cap').textContent = `Trade ${i}, ${t.date}, ${t.asset}: ${usd(profit(t), true)}. Running result ${usd(v[i], true)}.`; };
  svg.onpointerleave = () => { cross.setAttribute('x1', '-9'); cross.setAttribute('x2', '-9'); $('j-cap').textContent = rest; };
}

function render() {
  const list = sorted((example ?? saved).filter((t) => t.account === acc)), s = stats(list), none = !list.length;
  document.querySelectorAll<HTMLElement>('[data-acc]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.acc === acc)));
  document.querySelectorAll<HTMLElement>('[data-by]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.by === by)));
  $('j-eg').hidden = !example; $('j-files').hidden = !!example; form.inert = !!example; $('j-empty').hidden = !none; $('j-out').hidden = $('j-more').hidden = none; $('j-et').textContent = `No ${acc} trades yet`;
  ($('j-exp') as HTMLButtonElement).disabled = ($('j-clear') as HTMLButtonElement).disabled = !saved.length;
  if (none) return;
  $('j-rate').textContent = s.n ? pct(s.rate) : '–';
  $('j-me').style.left = s.rate * 100 + '%'; $('j-need').style.left = s.need * 100 + '%'; $('j-rng').style.left = s.low * 100 + '%'; $('j-rng').style.width = (s.high - s.low) * 100 + '%';
  const range = `With ${plural(s.n, 'trade')}, your real rate could be anywhere from ${Math.round(s.low * 100)}% to ${Math.round(s.high * 100)}%.`;
  $('j-say').textContent = { none: 'Every trade so far was refunded, so there is no win rate yet.', unclear: `You need ${pct(s.need)} at your average payout. ${range} That is too few to say whether your method works.`, behind: `You need ${pct(s.need)} at your average payout, and you are clearly below it. ${range} Stop using real money with this method.`, ahead: `You need ${pct(s.need)} at your average payout, and you are above it. ${range} Results can still turn, so keep your stakes small.` }[s.state];
  $('j-net').replaceChildren(money(s.net)); $('j-n').textContent = s.total.toLocaleString('en-US'); $('j-worst').textContent = String(s.worst);
  $('j-chase').hidden = s.raised < 3 || s.raised / s.losses < 0.3; $('j-chase').textContent = `You raised your stake after ${s.raised} of ${s.losses} losses. Chasing losses is the quickest way to empty an account.`;
  draw(list, s.curve);
  $('j-gh').textContent = { broker: 'Broker', asset: 'Asset', expiry: 'Trade length' }[by];
  $('j-groups').replaceChildren(...groups(list, by).map((g) => row([g.name, String(g.total), g.n ? pct(g.rate) : '–', g.n ? pct(g.need) : '–', money(g.net)], true)));
  const rev = [...list].reverse(), shown = all ? rev : rev.slice(0, 25);
  $('j-rows').replaceChildren(...shown.map((t) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'linkish'; b.textContent = 'Delete'; b.setAttribute('aria-label', `Delete ${t.asset} trade from ${t.date}`); b.hidden = !!example;
    b.addEventListener('click', () => { const before = saved; if (!write(saved.filter((x) => x.id !== t.id))) return; undo = t; render(); say('Trade deleted.', false, ['Undo', () => { if (undo && write(before)) { undo = null; render(); say('Trade restored.'); } }]); });
    return row([t.date, t.broker, t.asset, t.expiry, usd(t.stake), t.payout + '%', money(profit(t)), t.note, b]);
  }));
  $('j-all').hidden = all || rev.length <= 25; $('j-all').textContent = `Show all ${rev.length} trades`;
}

/** The example uses a fixed sequence, so every visitor sees the same trades. */
function makeExample(): Trade[] {
  let r = 11; const rnd = () => (r = r * 48271 % 2147483647) / 2147483647, out: Trade[] = []; let stake = 10;
  for (let i = 0; i < 60; i++) {
    const quick = rnd() < 0.45, win = rnd() < (quick ? 0.46 : 0.56), d = new Date(Date.UTC(2026, 10, 2 + Math.floor(i / 3)));
    out.push({ id: 'eg' + i, account: acc, date: d.toISOString().slice(0, 10), broker: rnd() < 0.6 ? 'Broker A' : 'Broker B', asset: ['EUR/USD', 'GBP/USD', 'Gold'][Math.floor(rnd() * 3)], expiry: quick ? 'Under 1 minute' : '6 to 60 minutes', stake, payout: quick ? 80 : 86, result: win ? 'win' : 'loss', note: '' });
    stake = !win && rnd() < 0.5 ? 20 : 10;
  }
  return out;
}

document.querySelectorAll<HTMLElement>('[data-acc]').forEach((b) => b.addEventListener('click', () => { acc = b.dataset.acc as Trade['account']; all = false; example = null; say(''); render(); }));
document.querySelectorAll<HTMLElement>('[data-by]').forEach((b) => b.addEventListener('click', () => { by = b.dataset.by as typeof by; render(); }));
$('j-all').addEventListener('click', () => { all = true; render(); });
$('j-egb').addEventListener('click', () => { example = makeExample(); say(''); render(); $('j-egx').focus(); });
$('j-egx').addEventListener('click', () => { example = null; render(); $('j-egb').focus(); });
form.addEventListener('submit', (e) => {
  e.preventDefault(); const fields = [...form.querySelectorAll<HTMLInputElement>('input, select')], wrong = fields.filter((f) => !f.checkValidity() || (f.required && !f.value.trim()));
  fields.forEach((f) => f.setAttribute('aria-invalid', String(wrong.includes(f)))); const t = parse({ ...Object.fromEntries(new FormData(form)), account: acc }), err = $('j-err');
  if (wrong.length || !t) { err.textContent = wrong[0]?.type === 'radio' ? 'Choose whether you won, lost or got a refund.' : 'Fill in the marked fields. Stake and payout must be above zero.'; err.hidden = false; wrong[0]?.focus(); return; }
  err.hidden = true; read(); if (!write([...saved, t])) return;
  form.querySelectorAll<HTMLInputElement>('[name=result]').forEach((x) => (x.checked = false)); form.querySelector<HTMLInputElement>('[name=note]')!.value = ''; render(); say('Trade added. The other details stay filled in for your next one.');
});
$('j-exp').addEventListener('click', () => { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([toCsv(saved)], { type: 'text/csv' })); a.href = u; a.download = `trade-journal-${today()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); });
$('j-imp').addEventListener('click', () => $('j-file').click());
$('j-file').addEventListener('change', async () => {
  const f = $<HTMLInputElement>('j-file'), file = f.files?.[0]; if (!file) return; const got = file.size < 5e6 ? fromCsv(await file.text()) : null; f.value = '';
  if (!got) return say('We could not read that file. Use a CSV saved from this journal, and keep its first row.', true);
  read(); const have = new Set(saved.map((t) => t.id)), fresh = got.trades.filter((t) => !have.has(t.id) && have.add(t.id)), same = got.trades.length - fresh.length;
  if (!write([...saved, ...fresh])) return; if (fresh.length && !fresh.some((t) => t.account === acc)) acc = fresh[0].account; render();
  say(`${plural(fresh.length, 'trade')} added.${same ? ` ${same} already here.` : ''}${got.skipped ? ` ${plural(got.skipped, 'row')} skipped because a value was missing or not valid.` : ''}`, !fresh.length && !!got.skipped);
});
$('j-clear').addEventListener('click', () => { if (confirm(`Delete all ${plural(saved.length, 'trade')}, demo and real? You cannot undo this. Save a CSV first if you want a copy.`) && write([])) { render(); say('All trades deleted.'); } });
const today = () => { const d = new Date(); return new Date(+d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
$<HTMLInputElement>('j-date').value = today(); addEventListener('storage', (e) => { if (e.key === KEY || e.key === null) { read(); render(); } });
read(); if (!saved.some((t) => t.account === 'demo') && saved.length) acc = 'real'; render();
