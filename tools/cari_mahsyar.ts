/** Mencari susunan teka-teki Mahsyar secara acak lalu menilainya dengan pemecah yang sama dengan uji. Pakai: node tools/cari_mahsyar.ts <arus|arus2|batu1|batu2|cahaya2> */
import { next, outs, route, type Dir, type Flow } from '../src/game/arus.ts';
import { answers, trace, type Light } from '../src/game/beam.ts';
import { Rolling } from '../src/game/rolling.ts';
import { solve } from '../src/game/yard.ts';
const kind = process.argv[2], end = Date.now() + 20000, R = Math.random, int = (n: number) => Math.floor(R() * n);
const best: { nilai: number; isi: string }[] = [];
const simpan = (nilai: number, isi: string) => { best.push({ nilai, isi }); best.sort((a, b) => b.nilai - a.nilai); best.length = Math.min(best.length, 3); };
while (Date.now() < end) {
  if (kind === 'arus' || kind === 'arus2') {
    const dua = kind === 'arus2', cols = dua ? 6 : 5, rows = 4, out: Record<string, string> = {}, f: Flow = { cols, rows, out, start: dua ? '0,0' : '0,3', goal: dua ? '5,3' : '4,0' };
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) for (const [d, back] of [['R', 'L'], ['D', 'U']] as [Dir, Dir][]) {
      const k = `${c},${r}`, to = next(k, d); if ((d === 'R' ? c + 1 >= cols : r + 1 >= rows) || R() < 0.1) continue;
      if (R() < 0.5) out[k] = (out[k] ?? '') + d; else out[to] = (out[to] ?? '') + back;
    }
    delete out[f.goal];
    const path = route(f, f.start); if (!path || path.length < (dua ? 13 : 9) || path.length > 16) continue;
    const seen = new Set([f.start]), q = [f.start]; for (const k of q) for (const d of outs(f, k)) { const t = next(k, d); if (!seen.has(t)) { seen.add(t); q.push(t); } }
    if ([...seen].some((k) => !route(f, k)) || seen.size < (dua ? 22 : 17)) continue;
    let k = f.start, pilih = 0, balik = 0; for (const d of path) { pilih += Number(outs(f, k).length > 1); k = next(k, d); }
    balik = Object.keys(out).filter((x) => outs(f, x).some((d) => next(x, d) === f.start)).length;
    if (dua && balik < 1) continue;
    simpan(pilih * 2 + balik * 3 - Math.abs(path.length - (dua ? 14 : 11)), JSON.stringify({ path: path.join(''), pilih, out }));
  } else if (kind === 'batu1' || kind === 'batu2') {
    const dua = kind === 'batu2', cols = 20, rows = dua ? 10 : 8, from = { c: 10, r: rows - 1 }, to = { c: 10, r: 0 };
    const g = Array.from({ length: rows }, () => Array(cols).fill('.')) as string[][], sungai = dua ? [1, 2] : [1];
    for (const r of sungai) g[r]!.fill('~');
    const a = sungai.length + 1;
    const taruh = (ch: string, n: number, r0: number, r1: number) => { for (let i = 0, t = 0; i < n && t < 200; t++) { const c = int(cols), r = r0 + int(r1 - r0); if (g[r]![c] === '.' && !(r === from.r && Math.abs(c - from.c) < 2)) { g[r]![c] = ch; i++; } } };
    taruh('#', dua ? 26 : 15, a + 1, rows); taruh('o', dua ? 4 : 2, a + 1, rows - 1);
    const map = g.map((x) => x.join('')), y = new Rolling(map), path = solve(y, from, (q) => q.open(from, to), dua ? 2500 : 1500);
    if (!path || path.length < (dua ? 6 : 3) || path.length > (dua ? 9 : 5)) continue;
    const belok = path.filter((p, i) => i && (p.i !== path[i - 1]!.i || p.dc !== path[i - 1]!.dc)).length;
    simpan(belok * 2 + new Set(path.map((p) => p.i)).size - 4 * Math.abs(path.length - (dua ? 7 : 3)), `${path.length} dorongan\n${map.join('\n')}`);
  } else {
    // Batu di kisi 4 x 4, sebagian diganti batu biasa atau dikosongkan; permata di tengah ruas yang dilewati satu jalur.
    const cols = 15, rows = 7, C = [1, 5, 9, 13], g = Array.from({ length: rows }, () => Array(cols).fill('.')) as string[][];
    for (const r of [0, 2, 4, 6]) for (const c of C) g[r]![c] = 'abcd'[int(4)]!;
    for (const ch of ['#', '#', '.']) g[int(4) * 2]![C[int(4)]!] = ch;
    const l: Light = { map: [], from: int(4) * 2, to: int(4) * 2 }, pasang = () => { l.map = g.map((x) => x.join('')); };
    pasang();
    const panjang = answers(l).filter((t) => new Set(t.map(String)).size >= 7).map((t) => trace(l, t.reduce<string[]>((m, [c, r]) => m.map((row, i) => (i === r ? row.slice(0, c) + 'abcd'['abcd'.indexOf(row[c]!) + 1 & 3] + row.slice(c + 1) : row)), l.map)).path);
    if (!panjang.length) continue;
    const jalur = panjang[int(panjang.length)]!, tengah = jalur.filter(([c, r]) => g[r]?.[c] === '.' && ((r % 2 === 0 && (c - 3) % 4 === 0) || (r % 2 === 1 && C.includes(c)))).sort(() => R() - .5);
    let jawab: [number, number][][] = [], n = 0;
    for (const [c, r] of tengah) { if (n === 4) break; g[r]![c] = 'o'; n++; }
    pasang(); if (n < 4) continue;
    jawab = answers(l); if (jawab.length !== 1) continue;
    const t = trace(l), hampir = tengah.slice(0, 4).reduce((sum, [c, r]) => { g[r]![c] = '.'; pasang(); const k = answers(l).length; g[r]![c] = 'o'; pasang(); return sum + k; }, 0), batu = new Set(jawab[0]!.map(String)).size;
    if (t.lit.size || t.path.length < 8 || jawab[0]!.length > 17 || jawab[0]!.length < 11) continue;
    simpan(hampir + batu * 2, `${jawab[0]!.length} putaran di ${batu} batu, ${hampir} jalan yang hampir benar, dari ${l.from} ke ${l.to}\n${l.map.join('\n')}`);
  }
}
for (const b of best) console.log(b.nilai, b.isi, '\n');
