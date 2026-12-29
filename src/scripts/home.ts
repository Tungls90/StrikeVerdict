const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const css = getComputedStyle(document.documentElement);
const tok = (n: string) => css.getPropertyValue(n).trim();
const UP = tok('--chart-up'), DOWN = tok('--chart-down'), INK = tok('--text'), GROUND = tok('--ground');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const N = 100, T = 100;

function fit(c: HTMLCanvasElement) {
  const w = c.clientWidth, h = c.clientHeight, d = Math.min(devicePixelRatio || 1, 2), x = c.getContext('2d')!;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h);
  return { x, w, h };
}
const strike = (x: CanvasRenderingContext2D, w: number, y: number) => {
  x.globalAlpha = 1; x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke();
  x.font = '580 15px "Archivo Variable", Arial'; const tw = x.measureText('Break even').width, tx = (w - Math.min(w - 40, 1216)) / 2;
  x.fillStyle = GROUND; x.fillRect(tx - 8, y - 14, tw + 16, 28); x.fillStyle = INK; x.fillText('Break even', tx, y + 5);
};

/* ---------- Hero ---------- */
const hc = $<HTMLCanvasElement>('hero-c'), P = $<HTMLInputElement>('sim-p'), W = $<HTMLInputElement>('sim-w');
let rnd = new Float32Array(0), paths: number[][] = [], raf = 0, shown = T;
const roll = () => { rnd = Float32Array.from({ length: N * T }, Math.random); };

function drawHero(upto: number) {
  shown = upto;
  const { x, w, h } = fit(hc), dock = $('dock').offsetHeight, narrow = w <= 860, H = h - dock;
  hc.parentElement!.style.setProperty('--dock', dock + 'px');
  const y0 = narrow ? H - 135 : H * .69, unit = narrow ? 3.6 : (H * .3) / 30;
  const X = (t: number) => (t / T) * (w - 16), Y = (v: number) => y0 - v * unit;
  const whole = Math.floor(upto), part = upto - whole;
  x.lineJoin = 'round';
  for (const a of paths) {
    const at = (t: number) => (t >= T ? a[T] : a[Math.floor(t)] + (a[Math.floor(t) + 1] - a[Math.floor(t)]) * (t % 1));
    const end = at(upto), col = end > 0 ? UP : DOWN;
    x.strokeStyle = x.fillStyle = col; x.beginPath();
    for (let t = 0; t <= whole; t++) x.lineTo(X(t), Y(a[t]));
    if (part) x.lineTo(X(upto), Y(end));
    x.globalAlpha = .07; x.lineWidth = 7; x.stroke();
    x.globalAlpha = .55; x.lineWidth = 1.4; x.stroke();
    x.globalAlpha = .2; x.beginPath(); x.arc(X(upto), Y(end), 9, 0, 7); x.fill();
    x.globalAlpha = 1; x.beginPath(); x.arc(X(upto), Y(end), 3.2, 0, 7); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  strike(x, w, y0);
  const won = paths.filter((a) => a[whole] > 0).length;
  $('k-up').textContent = String(won); $('k-down').textContent = String(N - won);
}

function update(play = false) {
  const p = +P.value, w = +W.value, pr = p / 100, wr = w / 100;
  paths = Array.from({ length: N }, (_, i) => { let s = 0; const a = [0]; for (let t = 0; t < T; t++) { s += rnd[i * T + t] < wr ? pr : -1; a.push(s); } return a; });
  const ev = Math.round(1000 * (wr * pr - (1 - wr)));
  $('sim-po').textContent = p + '%'; $('sim-wo').textContent = w + '%';
  const avg = ev === 0 ? 'the average trader breaks even' : `expect to ${ev > 0 ? 'gain' : 'lose'} about $${Math.abs(ev)} for every $1,000 staked`;
  $('sim-out').textContent = `${p >= 80 && p < 90 ? 'An' : 'A'} ${p}% payout needs ${(10000 / (100 + p)).toFixed(1)}% wins to break even. Winning ${w}%, ${avg}.`;
  cancelAnimationFrame(raf);
  if (!play || calm.matches) return drawHero(T);
  const t0 = performance.now();
  const step = (now: number) => { const k = Math.min(Math.max((now - t0) / 2400, 0), 1); drawHero(T * (1 - (1 - k) ** 2.2)); if (k < 1) raf = requestAnimationFrame(step); };
  drawHero(0); raf = requestAnimationFrame(step);
}
roll(); update(true);
P.addEventListener('input', () => update()); W.addEventListener('input', () => update());
$('sim-r').addEventListener('click', () => { roll(); update(true); });

/* ---------- Scroll scene ---------- */
const fall = $('fall'), fc = $<HTMLCanvasElement>('fall-c');
const brokers: { n: string; p: number }[] = JSON.parse($('fall-data').textContent!);
// Win counts follow the exact 50% distribution, so the scene is the same on every visit.
const wins: number[] = [];
{ let c = Math.pow(.5, T), cum = c, k = 0; for (let i = 0; i < N; i++) { while (cum < (i + .5) / N) { k++; c = (c * (T - k + 1)) / k; cum += c; } wins.push(k); } }
const slot = wins.map((_, i) => (i * 37) % N);
let queued = false;
function drawFall() {
  queued = false;
  const r = fall.getBoundingClientRect(), span = r.height - innerHeight;
  if (r.bottom < 0 || r.top > innerHeight) return;
  const k = Math.min(Math.max((68 - r.top) / span, 0), 1), pay = 98 - 38 * k, p = pay / 100;
  const { x, w, h } = fit(fc), y0 = h * (w < 700 ? .62 : .52), unit = (h - y0 - 112) / 42, edge = Math.min(60, w * .06);
  let up = 0; x.globalCompositeOperation = 'lighter';
  wins.forEach((v, i) => {
    const s = v * p - (T - v), px = edge + (slot[i] / (N - 1)) * (w - edge * 2), py = Math.min(Math.max(y0 - s * unit, 12), h - 12), good = s > 0; if (good) up++;
    x.strokeStyle = x.fillStyle = good ? UP : DOWN;
    x.globalAlpha = .35; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, y0); x.lineTo(px, py); x.stroke();
    x.globalAlpha = .18; x.beginPath(); x.arc(px, py, 13, 0, 7); x.fill();
    x.globalAlpha = 1; x.beginPath(); x.arc(px, py, 5, 0, 7); x.fill();
  });
  x.globalCompositeOperation = 'source-over'; strike(x, w, y0);
  $('fall-n').textContent = String(up); $('fall-p').textContent = Math.round(pay) + '%';
  const near = brokers.filter((b) => Math.abs(b.p - pay) < 2.2).sort((a, b) => Math.abs(a.p - pay) - Math.abs(b.p - pay))[0];
  $('fall-b').textContent = near ? `${near.n} pays up to ${near.p}%.` : pay < 63 ? 'Several brokers pay about 60% on gold or crypto.' : 'Payouts drop at quiet hours and on less traded assets.';
}
const queue = () => { if (!queued) { queued = true; requestAnimationFrame(drawFall); } };
addEventListener('scroll', queue, { passive: true }); queue();
new ResizeObserver(() => { cancelAnimationFrame(raf); drawHero(T); queue(); }).observe(document.documentElement);
document.fonts?.ready.then(() => { if (shown === T) drawHero(T); queue(); });
