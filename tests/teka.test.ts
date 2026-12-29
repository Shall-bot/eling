import { expect, test } from 'vitest';
import { FUEL, BURN, HALLS_LIT, TALL, walled, WIDE } from '../src/game/flame';
import { KEYS, Maze, MAZES } from '../src/game/gerbang';
import { solve } from '../src/game/yard';
import { Walker, type Point } from '../src/game/path';

/** Ubah jadi true untuk mencetak jarak dan jalan keluarnya. */
const LIHAT = false as boolean, SPEED = 92;
const far = (w: Walker, a: Point, b: Point): number => { let d = 0, p = a; for (const q of w.to(a, b)) { d += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return d / SPEED; };

test('api: tiap obor terjangkau lewat sambungan, tapi tidak semuanya langsung dari tungku', () => {
  HALLS_LIT.forEach((h, k) => {
    const w = new Walker(WIDE, TALL, (x, y) => x < 14 || x > WIDE - 14 || y < 108 || y > TALL - 8 || walled(x, y, [false, false]));
    const spot = (p: Point): Point => ({ x: p.x, y: p.y + 14 }), pts = [h.fire, ...h.torches].map(spot);
    const d = pts.map((a) => pts.map((b) => far(w, a, b)));
    if (LIHAT) console.log('ruang', k + 1, d.map((r) => r.map((v) => v.toFixed(1)).join(' ')).join(' | '));
    const lit = new Set([0]); for (let i = 0; i < 9; i++) for (let b = 1; b < pts.length; b++) if ([...lit].some((a) => d[a]![b]! < FUEL - 0.5)) lit.add(b);
    expect(lit.size).toBe(pts.length);
    expect(d[0]!.slice(1).filter((v) => v > FUEL + 0.3).length).toBeGreaterThan(0);
    // Mangkuk retak: menuntaskan satu sisi dulu sambil berlari cukup, bolak-balik tidak. Api di tangan boleh diisi lagi di obor yang awet.
    const short = h.torches.flatMap((t, i) => (t.short ? [i + 1] : []));
    if (!short.length) return;
    const steady = pts.map((_, i) => i).filter((i) => !short.includes(i)), RUN = 1.8;
    const leg = (a: number, b: number) => Math.min(d[a]![b]! < FUEL - 0.3 ? d[a]![b]! : Infinity, ...steady.filter((q) => d[a]![q]! < FUEL - 0.3 && d[q]![b]! < FUEL - 0.3).map((q) => d[a]![q]! + d[q]![b]!));
    const orders = (l: number[]): number[][] => (l.length ? l.flatMap((x) => orders(l.filter((y) => y !== x)).map((r) => [x, ...r])) : [[]]);
    const time = orders(short).map((o) => o.slice(1).reduce((t, b, i) => t + leg(o[i]!, b), 0) / RUN).sort((a, b) => a - b);
    expect(time[0]).toBeLessThan(BURN - 5); expect(time.filter((t) => t < BURN - 0.5).length).toBe(8); expect(time[8]).toBeGreaterThan(BURN - 0.5);
  });
});

/** Banyaknya dorongan sampai Asep sendiri berjalan keluar, setahap demi setahap seperti tombol Petunjuk; null = buntu. `still` = batu yang tidak boleh digeser. */
function finish(map: readonly string[], still = false): number | null {
  const m = new Maze(map), s0 = m.sample, go = m.push.bind(m); if (still) m.push = (i, a, b) => (i === s0 ? null : go(i, a, b));
  let at = m.from, n = 0;
  while (!m.exits(at)) {
    const path = solve(m, at, m.aim(at), 20000, m.settled(at)); if (!path?.length) return null;
    for (const p of path) { expect(m.reach(at).has(p.stand.r * m.cols + p.stand.c)).toBe(true); const c = m.crates[p.i]!; m.push(p.i, p.dc, p.dr); at = { c: c.c, r: c.r }; n++; }
  }
  return n;
}
test('labirin: Asep bisa keluar, batu contohnya harus digeser, dan setiap tombolnya perlu', () => {
  const long = MAZES.map(({ map }) => {
    const m = new Maze(map); expect(m.through).toBe(false); expect(m.held('a')).toBe(true);
    expect(finish(map, true)).toBeNull();
    for (const k of KEYS.slice(1).filter((q) => map.join('').includes(q))) expect(finish(map.map((r) => r.replace(k, '.')))).toBeNull();
    return finish(map);
  });
  expect(long).toEqual([24, 31]);
}, 60000);
