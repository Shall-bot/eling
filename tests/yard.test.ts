import { expect, it } from 'vitest';
import { CANAL, LANE } from '../src/content/teka';
import { solve, Yard } from '../src/game/yard';

it.each([['jalan', LANE, 5], ['selokan', CANAL, 8]] as const)('teka-teki %s tertutup di awal dan punya jawaban', (_, t, pushes) => {
  const y = new Yard(t.map, [t.from, t.to]), done = (q: Yard) => q.open(t.from, t.to);
  expect(done(y)).toBe(false);
  const path = solve(y, { c: 2, r: 3 }, done)!;
  expect(path).toHaveLength(pushes);
  for (const p of path) expect(y.push(p.i, p.dc, p.dr)).not.toBeNull();
  expect(done(y)).toBe(true);
  y.reset();
  expect(done(y)).toBe(false);
});
it('peti tertahan dinding, peti lain, dan tempat orang; peti di air menjadi pijakan', () => {
  const y = new Yard(['.o~#', '.oo.'], [{ c: 0, r: 0 }]);
  expect([y.push(0, 0, 1), y.push(0, -1, 0), y.push(1, 1, 0)]).toEqual([null, null, null]);
  expect(y.free(2, 0)).toBe(false);
  expect(y.push(0, 1, 0)).toBe('sink');
  expect(y.free(2, 0)).toBe(true);
  expect(y.push(1, 0, -1)).toBe('slide');
});
