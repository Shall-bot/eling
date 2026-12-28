/** Mencari susunan teka-teki dorong secara acak lalu menilainya dengan pemecah yang sama dengan uji. Pakai: node tools/cari_teka.ts <jalan|air> */
import { solve, Yard, type Cell } from '../src/game/yard.ts';
const kind = process.argv[2], end = Date.now() + 25000, R = Math.random;
const best: { n: number; map: string[]; turns: number }[] = [];
while (Date.now() < end) {
  const cols = 14, g = Array.from({ length: 5 }, () => Array(cols).fill('.')) as string[][];
  const me: Cell = { c: 1, r: 3 }, from: Cell = { c: 1, r: 2 }, to: Cell = { c: 12, r: 1 };
  const put = (ch: string, n: number, c0: number, c1: number, r0 = 0, r1 = 5) => { for (let k = 0; k < n;) { const c = c0 + Math.floor(R() * (c1 - c0)), r = r0 + Math.floor(R() * (r1 - r0)); if (g[r]![c] === '.') { g[r]![c] = ch; k++; } } };
  if (kind === 'jalan') { for (const r of [0, 4]) for (let c = 4; c < 9; c++) if (R() < 0.75) g[r]![c] = '#'; put('#', 4, 4, 9, 1, 4); put('o', 4, 4, 9); }
  else { for (let r = 0; r < 5; r++) g[r]![8] = g[r]![9] = '~'; put('#', 7, 3, 8); put('o', 3, 3, 8); }
  const map = g.map((r) => r.join('')), y = new Yard(map, [from, to]);
  if (!y.free(me.c, me.r) || y.open(from, to)) continue;
  const path = solve(y, me, (q) => q.open(from, to), 5000);
  if (!path) continue;
  // Dorongan yang mubazir membosankan; pergantian peti atau arah yang bikin mikir.
  const turns = path.filter((p, i) => i && (p.i !== path[i - 1]!.i || p.dc !== path[i - 1]!.dc)).length, used = new Set(path.map((p) => p.i)).size;
  if (used < (kind === 'jalan' ? 3 : 2) || path.length > (kind === 'jalan' ? 9 : 10)) continue;
  best.push({ n: path.length, map, turns }); best.sort((a, b) => b.turns - a.turns || a.n - b.n); best.length = Math.min(best.length, 5);
}
for (const b of best) console.log(`${b.n} dorongan, ${b.turns} belokan\n${b.map.join('\n')}\n`);
