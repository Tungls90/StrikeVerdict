type B = { s: string; dep: number; exp: string; lic: string; plat: string; short: boolean; long: boolean; licence: boolean; nofee: boolean; copy: boolean; mt: boolean; pay: boolean; top: number; n: string };
type Answers = { budget?: string; length?: string; need?: string };
const root = document.getElementById('quiz')!, data: B[] = JSON.parse(document.getElementById('quiz-data')!.textContent!);
const steps = [...root.querySelectorAll<HTMLElement>('.quiz-step')], order = ['budget', 'length', 'need', 'result'];
const note = document.getElementById('quiz-n')!, title = document.getElementById('quiz-r')!, intro = note.textContent!;
let ans: Answers = {};

/** One check per answer: does it fit, and what do we tell the reader? */
const checks = (b: B, a: Answers) => {
  const out: { ok: boolean; text: string; weight: number }[] = [];
  if (a.budget) out.push({ ok: b.dep <= +a.budget, text: `Minimum deposit is $${b.dep}`, weight: 2 });
  if (a.length) out.push({ ok: a.length === 'mid' || (a.length === 'short' ? b.short : b.long), text: `Trades last ${b.exp.replace(' to ', ' up to ').replace(/^/, 'from ')}`, weight: 2 });
  if (a.need) {
    const k = a.need as 'licence' | 'nofee' | 'copy' | 'mt' | 'pay', ok = b[k];
    const text = { licence: ok ? `Licence: ${b.lic}` : 'No licence that covers binary options clients', nofee: ok ? 'No standard withdrawal fee' : 'Some withdrawals cost a fee', copy: ok ? 'Has copy trading' : 'No copy trading reported', mt: ok ? `Platforms: ${b.plat}` : 'No MetaTrader', pay: `Advertises payouts up to ${b.top}%` }[k];
    out.push({ ok, text, weight: 3 });
  }
  return out;
};
const fits = (b: B, a: Answers) => checks(b, a).every((c) => c.ok);
/** Up to two full matches, or the two closest. `data` is ordered by licence, then fewest alerts, which settles ties. */
const pick = (a: Answers) => {
  const full = data.filter((b) => fits(b, a));
  if (full.length) return { full: full.length, list: full.slice(0, 2), rest: full.slice(2) };
  const sum = (b: B) => checks(b, a).reduce((n, c) => n + (c.ok ? c.weight : 0), 0);
  return { full: 0, list: [...data].sort((x, y) => sum(y) - sum(x)).slice(0, 2), rest: [] as B[] };
};

function show(id: string, focus = true) {
  steps.forEach((s) => (s.hidden = s.dataset.step !== id));
  let on = data.filter((b) => fits(b, ans)).map((b) => b.s);
  if (id === 'result') {
    const { full, list, rest } = pick(ans); on = [...list, ...rest].map((b) => b.s);
    const also = document.getElementById('quiz-also')!; also.hidden = !rest.length;
    also.replaceChildren('Also fits: ', ...rest.flatMap((b, i) => { const a = document.createElement('a'); a.href = `/reviews/${b.s}/`; a.textContent = b.n; return i ? [', ', a] : [a]; }));
    title.textContent = !full ? 'No perfect match, but these come closest' : list.length === 1 ? 'One broker fits all three answers' : full > 2 ? 'Start with these two' : 'These two fit all three answers';
    note.textContent = full > 2 ? `${full} brokers fit all three answers. Licensed brokers with the fewest alerts come first.` : full ? 'Read the review before you deposit.' : 'The points marked down are what each broker misses.';
    root.querySelectorAll<HTMLElement>('.qres').forEach((r) => {
      const b = list.find((x) => x.s === r.dataset.s); r.hidden = !b; if (!b) return;
      r.style.order = String(list.indexOf(b));
      r.querySelector('.pc')!.replaceChildren(...checks(b, ans).map((c) => { const li = document.createElement('li'); li.className = c.ok ? 'p' : 'c'; li.textContent = c.text; return li; }));
    });
  } else note.textContent = Object.keys(ans).length ? `${on.length} of ${data.length} brokers still fit.` : intro;
  root.querySelectorAll<HTMLElement>('.quiz-logos li').forEach((l) => l.classList.toggle('out', !on.includes(l.dataset.s!)));
  if (focus) steps.find((s) => !s.hidden)!.querySelector<HTMLElement>('h3')!.focus({ preventScroll: true });
  if (focus && root.getBoundingClientRect().top < 0) root.scrollIntoView({ block: 'start' });
}
root.addEventListener('click', (e) => {
  const t = (e.target as HTMLElement).closest('button'); if (!t) return;
  const id = t.closest<HTMLElement>('.quiz-step')!.dataset.step!, i = order.indexOf(id);
  if (t.id === 'quiz-again') { ans = {}; root.querySelectorAll('.qopt').forEach((o) => o.removeAttribute('aria-pressed')); return show('budget'); }
  if (t.classList.contains('quiz-back')) {
    // Drop this answer and the one before it, but leave the earlier choice marked.
    delete ans[id as keyof Answers]; delete ans[order[i - 1] as keyof Answers]; return show(order[i - 1]);
  }
  if (!t.classList.contains('qopt')) return;
  t.parentElement!.querySelectorAll('.qopt').forEach((o) => o.setAttribute('aria-pressed', String(o === t)));
  ans[id as keyof Answers] = t.dataset.v; show(order[i + 1]);
});
root.hidden = false; show('budget', false);
