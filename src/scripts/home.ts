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
const textLeft = () => { const c = document.querySelector<HTMLElement>('.hero-copy')!; return c.offsetLeft; };
const strike = (x: CanvasRenderingContext2D, w: number, y: number) => {
  x.globalAlpha = 1; x.strokeStyle = INK; x.lineWidth = 2; x.beginPath(); x.moveTo(0, y); x.lineTo(w, y); x.stroke();
  x.font = '580 15px "Archivo Variable", Arial'; const tw = x.measureText('Break even').width, tx = textLeft();
  x.fillStyle = GROUND; x.fillRect(tx - 8, y - 14, tw + 16, 28); x.fillStyle = INK; x.fillText('Break even', tx, y + 5);
};

/* ---------- Hero ---------- */
const hc = $<HTMLCanvasElement>('hero-c');
let rnd = new Float32Array(0), paths: number[][] = [], raf = 0, shown = T;
const roll = () => { rnd = Float32Array.from({ length: N * T }, Math.random); };

function drawHero(upto: number) {
  shown = upto;
  const { x, w, h } = fit(hc), dock = $('dock').offsetHeight, narrow = w <= 860, H = h - dock;
  hc.parentElement!.style.setProperty('--dock', dock + 'px');
  const copy = hc.parentElement!.querySelector<HTMLElement>('.hero-copy')!, bottom = Math.max(...[...copy.children].map((e) => (e as HTMLElement).offsetTop + (e as HTMLElement).offsetHeight)) + copy.offsetTop;
  // The paths fill the space between the copy and the brokers, and the strike line always leaves room for the count above it.
  const y0 = narrow ? H - 105 : Math.max(bottom + (H - bottom) * .35, bottom + 100), unit = narrow ? 2.8 : (H - y0) / 37;
  // On wide screens the paths stop inside the text column, so the two counts sit beside their ends.
  const end = narrow ? w - 16 : copy.offsetLeft + copy.offsetWidth - 150;
  hc.parentElement!.style.setProperty('--end-x', end + 22 + 'px'); hc.parentElement!.style.setProperty('--end-y', y0 + 'px');
  const X = (t: number) => (t / T) * end, Y = (v: number) => y0 - v * unit;
  const whole = Math.floor(upto), part = upto - whole;
  x.lineJoin = 'round';
  for (const a of paths) {
    const at = (t: number) => (t >= T ? a[T] : a[Math.floor(t)] + (a[Math.floor(t) + 1] - a[Math.floor(t)]) * (t % 1));
    const fin = at(upto), col = fin > 0 ? UP : DOWN;
    x.strokeStyle = x.fillStyle = col; x.beginPath();
    for (let t = 0; t <= whole; t++) x.lineTo(X(t), Y(a[t]));
    if (part) x.lineTo(X(upto), Y(fin));
    x.globalAlpha = .07; x.lineWidth = 7; x.stroke();
    x.globalAlpha = .55; x.lineWidth = 1.4; x.stroke();
    x.globalAlpha = .2; x.beginPath(); x.arc(X(upto), Y(fin), 9, 0, 7); x.fill();
    x.globalAlpha = 1; x.beginPath(); x.arc(X(upto), Y(fin), 3.2, 0, 7); x.fill();
  }
  x.globalCompositeOperation = 'source-over';
  strike(x, w, y0);
  const won = paths.filter((a) => a[whole] > 0).length;
  $('k-up').textContent = String(won); $('k-down').textContent = String(N - won);
}

function update(play = false) {
  const pr = .82, wr = .5; // an 82% payout, half the trades won
  paths = Array.from({ length: N }, (_, i) => { let s = 0; const a = [0]; for (let t = 0; t < T; t++) { s += rnd[i * T + t] < wr ? pr : -1; a.push(s); } return a; });
  cancelAnimationFrame(raf);
  if (!play || calm.matches) return drawHero(T);
  const t0 = performance.now();
  const step = (now: number) => { const k = Math.min(Math.max((now - t0) / 2400, 0), 1); drawHero(T * (1 - (1 - k) ** 2.2)); if (k < 1) raf = requestAnimationFrame(step); };
  drawHero(0); raf = requestAnimationFrame(step);
}
roll(); update(true);
$('sim-r').addEventListener('click', () => { roll(); update(true); });

new ResizeObserver(() => { cancelAnimationFrame(raf); drawHero(T); }).observe(document.documentElement);
document.fonts?.ready.then(() => { if (shown === T) drawHero(T); });
