/** How many of 100 traders finish 100 equal trades in profit. Exact odds: a win pays the payout, a loss costs the stake. */
export function inProfit(payout: number, winRate = 50) {
  const w = winRate / 100; let p = (1 - w) ** 100, sum = 0;
  for (let v = 0; v <= 100; v++) { if (v) p *= ((101 - v) / v) * (w / (1 - w)); if (v * payout > (100 - v) * 100) sum += p; }
  return Math.round(sum * 100);
}
/** One dot is one trader. Dots fill in columns of two, so a row also reads as a bar. */
export const dots = (from: number, to: number) => Array.from({ length: to - from }, (_, i) => `M${((from + i) >> 1) + .5} ${(from + i) % 2 + .5}h0`).join('');
