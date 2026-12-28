import { expect, it } from 'vitest';
import { Walker, type Point } from '../src/game/path';

// Ruang 120x120 dengan dinding tengah yang hanya terbuka di bawah, dan kotak tertutup di kanan atas.
const wall = (x: number, y: number) => x < 6 || y < 6 || x > 114 || y > 114
  || (x > 54 && x < 66 && y < 90) || (x > 84 && y > 24 && y < 30) || (x > 84 && x < 90 && y < 30);
const w = new Walker(120, 120, wall);
const safe = (from: Point, path: Point[]) => path.every((p, i) => w.clear(i ? path[i - 1]! : from, p));

it('lurus saja kalau tidak ada halangan', () => {
  expect(w.to({ x: 20, y: 20 }, { x: 40, y: 80 })).toEqual([{ x: 40, y: 80 }]);
});
it('memutari dinding dan berhenti tepat di titik tujuan', () => {
  const from = { x: 20, y: 20 }, path = w.to(from, { x: 80, y: 40 });
  expect(path.length).toBeGreaterThan(1);
  expect(path.at(-1)).toEqual({ x: 80, y: 40 });
  expect(safe(from, path)).toBe(true);
});
it('mendekat sebisanya kalau yang diketuk benda atau ruang tertutup', () => {
  const from = { x: 20, y: 20 }, benda = w.to(from, { x: 60, y: 40 }).at(-1)!, tutup = w.to(from, { x: 100, y: 15 }), akhir = tutup.at(-1)!;
  expect(wall(benda.x, benda.y)).toBe(false);
  expect(Math.hypot(benda.x - 60, benda.y - 40)).toBeLessThan(12);
  expect(safe(from, tutup)).toBe(true);
  expect(wall(akhir.x, akhir.y)).toBe(false);
});
it('mencari tempat terdekat untuk bicara', () => {
  const from = { x: 20, y: 20 }, orang = { x: 80, y: 50 }, dekat = (p: Point) => Math.hypot(p.x - orang.x, p.y - orang.y) < 20;
  const path = w.near(from, dekat)!;
  expect(dekat(path.at(-1)!)).toBe(true);
  expect(safe(from, path)).toBe(true);
  expect(w.near(orang, dekat)).toEqual([]);
  expect(w.near(from, () => false)).toBeNull();
});
