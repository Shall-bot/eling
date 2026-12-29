/** Mencari labirin bertombol untuk Mizan secara acak, dinilai dengan pemecah yang sama dengan uji. Pakai: node tools/cari_labirin.ts <1|2> */
import { KEYS, Maze } from '../src/game/gerbang.ts';
import { solve } from '../src/game/yard.ts';
const dua = process.argv[2] === '2', end = Date.now() + 38000, R = Math.random, int = (n: number) => Math.floor(R() * n), W = 21, H = 14, MID = 10;
const n = dua ? 3 : 2, lo = dua ? 16 : 8, hi = dua ? 34 : 24;
const best: { nilai: number; isi: string }[] = []; let coba = 0;
while (Date.now() < end) {
  const g = Array.from({ length: H }, () => Array(W).fill('#')) as string[][];
  // Aula di bawah dan kamar-kamar di atas satu dinding. Semua dinding dua petak tebalnya supaya bidang atasnya sama lebar dengan dinding tegak.
  // Semua gerbang ada di dinding tengah, jadi selalu tampak utuh dari depan; yang merah menuju jalan keluar.
  const y = 5, bawah = y + 2, p = 5 + int(3), q = dua ? 13 + int(3) : W - 1, isi = (c0: number, c1: number, r0: number, r1: number) => { for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) g[r]![c] = '.'; };
  isi(1, p - 1, 2, y - 1); isi(p + 1, q - 1, 2, y - 1); if (dua) isi(q + 1, W - 2, 2, y - 1); isi(1, W - 2, bawah, H - 3);
  const pintu = (ch: string, c: number) => { g[y]![c] = g[y + 1]![c] = ch; };
  pintu('A', 2 + int(p - 3)); pintu('B', p + 2 + int(Math.min(5, q - p - 3))); if (dua) pintu('C', q + 2 + int(W - 4 - q)); for (const r of [0, 1, H - 2, H - 1]) g[r]![MID] = '.';
  const taruh = (ch: string, c0: number, c1: number, r0: number, r1: number) => { for (let t = 0; t < 60; t++) { const c = c0 + int(c1 - c0 + 1), r = r0 + int(r1 - r0 + 1); if (g[r]![c] === '.' && !(c === MID && (r === 2 || r === H - 3)) && !(r === bawah && 'ABC'.includes(g[r - 1]![c]!))) { g[r]![c] = ch; return; } } };
  // Satu tombol sudah ditindih batu sejak awal: gerbang biru terbuka sebagai contoh.
  taruh('1', 1, W - 2, bawah, H - 3); taruh('o', 1, W - 2, bawah, H - 3); if (dua) { taruh('o', 1, W - 2, bawah, H - 3); taruh('b', q + 1, W - 2, 2, y - 1); taruh('c', 1, W - 2, bawah, H - 3); } else taruh('b', 1, p - 1, 2, y - 1);
  const isinya = g.map((r) => r.join('')).join(''); if ([...'1bo'].some((k) => !isinya.includes(k)) || (dua && !isinya.includes('c'))) continue;
  // Penghalang di aula: tiang api sendirian, atau dinding tegak dua petak.
  for (let i = 0; i < 4 + int(5); i++) {
    const c = 1 + int(W - 2), r = bawah + int(4), t = R() < 0.45 ? 2 : 1, cells = Array.from({ length: t }, (_, k) => r + k);
    if (c !== MID && cells.every((k) => g[k]![c] === '.' && !'ABC'.includes(g[k - 1]![c]!))) cells.forEach((k) => { g[k]![c] = '#'; });
  }
  const tembok = (c: number, r: number) => g[r]?.[c] === '#', tipis = g.some((b, r) => r > y + 1 && r < H - 2 && b.some((ch, c) => c > 0 && c < W - 1 && ch === '#' && !tembok(c, r + 1) && !tembok(c, r - 1) && (tembok(c - 1, r) || tembok(c + 1, r))));
  if (tipis) continue;
  const map = g.map((x) => x.join('')), m0 = new Maze(map); coba++;
  if (m0.through) continue;
  const path = solve(m0, m0.from, (_, at) => m0.exits(at), dua ? 6000 : 4000); if (!path || path.length < lo || path.length > hi) continue;
  // Batu contohnya harus ikut digeser.
  const diam = new Maze(map), s0 = diam.sample, dorong = diam.push.bind(diam); diam.push = (i, a, b) => (i === s0 ? null : dorong(i, a, b));
  if (solve(diam, diam.from, (_, at) => diam.exits(at), 9000)) continue;
  // Semua tombol harus benar-benar perlu.
  if (KEYS.slice(1, n).some((k) => { const m = new Maze(map.map((q) => q.replace(k, '.'))); return !!solve(m, m.from, (_, at) => m.exits(at), 3000); })) continue;
  const ganti = path.filter((p, i) => i && p.i !== path[i - 1]!.i).length, belok = path.filter((p, i) => i && p.i === path[i - 1]!.i && p.dc !== path[i - 1]!.dc).length;
  best.push({ nilai: new Set(path.map((p) => p.i)).size * 4 + belok * 2 + ganti * (dua ? 3 : 1) + new Set(path.map((p) => Math.floor(p.stand.c / 4))).size * 2, isi: `${path.length} dorongan, belok ${belok}, ganti batu ${ganti}\n${map.join('\n')}` });
  best.sort((a, b) => b.nilai - a.nilai); best.length = Math.min(best.length, 3);
}
console.log(coba, 'dicoba'); for (const b of best) console.log(b.nilai.toFixed(1), b.isi);
