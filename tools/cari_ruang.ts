/** Tahap kedua labirin Mizan: di ruang sesudah gerbang merah, satu batu harus sampai ke pemicu hijau yang membuka jalan keluar. Acak, dinilai pemecah yang sama dengan uji. node tools/cari_ruang.ts <kolom gerbang merah> <sedikitnya> <sebanyaknya> */
import { Maze } from '../src/game/gerbang.ts';
import { solve } from '../src/game/yard.ts';
const [red, lo, hi] = process.argv.slice(2).map(Number) as [number, number, number], end = Date.now() + 25000, int = (n: number) => Math.floor(Math.random() * n);
let best = { v: 0, isi: '' }, coba = 0;
while (Date.now() < end) {
  const g = Array.from({ length: 10 }, () => Array(21).fill('#')) as string[][];
  for (let r = 2; r < 7; r++) for (let c = 8; c < 20; c++) g[r]![c] = '.';
  g[0]![10] = g[1]![10] = 'C'; g[7]![red] = g[8]![red] = '.';
  for (let i = 0; i < 5 + int(6); i++) { const c = 8 + int(12), r = 2 + int(5), t = Math.random() < 0.5 ? 2 : 1; if ((r === 2 && c === 10) || (r + t > 6 && Math.abs(c - red) < 1)) continue; for (let k = r; k < Math.min(7, r + t); k++) g[k]![c] = '#'; }
  const taruh = (ch: string) => { for (;;) { const c = 8 + int(12), r = 2 + int(5); if (g[r]![c] === '.' && !(r === 2 && c === 10) && !(r === 6 && c === red)) { g[r]![c] = ch; return; } } };
  taruh('o'); taruh('c');
  // Dinding harus sedikitnya dua petak tegak, atau tiang yang benar-benar sendirian.
  const w = (c: number, r: number) => g[r]?.[c] === '#';
  if (g.some((b, r) => r > 1 && r < 7 && b.some((_, c) => c > 7 && c < 20 && w(c, r) && !w(c, r + 1) && !w(c, r - 1) && (w(c - 1, r) || w(c + 1, r))))) continue;
  coba++; const m = new Maze(g.map((r) => r.join(''))), at = { c: red, r: 7 }, p = solve(m, at, (_, q) => m.exits(q), 3000); if (!p || p.length < lo || p.length > hi) continue;
  const belok = p.filter((q, i) => i && (q.dc !== p[i - 1]!.dc || q.dr !== p[i - 1]!.dr)).length, v = belok * 3 + p.length; if (v > best.v) best = { v, isi: `${p.length} dorongan, belok ${belok}\n` + g.slice(0, 7).map((r) => r.join('')).join('\n') };
}
console.log(coba, best.isi);
