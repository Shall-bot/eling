import { expect, it } from 'vitest';
import { FLOW, FLOW2, LIGHT, LIGHT2, POOLS } from '../src/content/mahsyar';
import { next, outs, route } from '../src/game/arus';
import { answer, answers, trace, turn } from '../src/game/beam';
import { Rolling } from '../src/game/rolling';
import { solve } from '../src/game/yard';

it.each([['pertama', FLOW, 11], ['kedua', FLOW2, 14]] as const)('arus manusia %s: dari tanah lapang mana pun yang bisa dicapai, tujuannya tetap bisa dicapai', (_, flow, long) => {
  expect(route(flow, flow.start)).toHaveLength(long);
  const seen = new Set([flow.start]);
  for (const k of seen) { expect(route(flow, k), k).not.toBeNull(); for (const d of outs(flow, k)) seen.add(next(k, d)); }
  // Tidak ada dua arus yang berlawanan di lorong yang sama.
  for (const k of Object.keys(flow.out)) for (const d of outs(flow, k)) expect(outs(flow, next(k, d)).some((e) => next(next(k, d), e) === k)).toBe(false);
});

it.each([['pertama', POOLS.lower, 3], ['kedua', POOLS.upper, 7]] as const)('genangan %s tertutup di awal dan punya jawaban', (_, map, pushes) => {
  const y = new Rolling(map), from = { c: 10, r: map.length - 1 }, to = { c: 10, r: 0 };
  expect(y.open(from, to)).toBe(false);
  const path = solve(y, from, (q) => q.open(from, to), 6000)!;
  expect(path).toHaveLength(pushes);
  for (const p of path) expect(y.push(p.i, p.dc, p.dr)).not.toBeNull();
  expect(y.open(from, to)).toBe(true);
});

it('batu menggelinding sampai tertahan atau jatuh ke genangan', () => {
  const y = new Rolling(['o...#', '.....', '~~~~~']);
  expect([y.push(0, 1, 0), y.last]).toEqual(['slide', { c: 3, r: 0 }]);
  expect([y.push(0, 0, 1), y.last]).toEqual(['sink', { c: 3, r: 2 }]);
  expect(y.free(3, 2)).toBe(true);
});

it('sinar selalu keluar lewat bukaan geodenya, dari mana pun datangnya', () => {
  // Sinar masuk dari kiri, naik lewat geode pertama, lalu mengenai geode kedua dari bawah.
  const end = (face: string) => trace({ map: ['...', `.${face}.`, '.a.'], from: 2, to: 1 }).path.at(-1);
  expect([end('a'), end('b'), end('d')]).toEqual([[1, -1], [3, 1], [-1, 1]]);
  // Yang datang tepat dari depannya memantul balik, dan yang berputar-putar tetap berhenti.
  expect(trace({ map: ['.d.'], from: 0, to: 0 }).path.at(-1)).toEqual([-1, 0]);
  expect(trace({ map: ['.b.d.'], from: 0, to: 0 }).path.length).toBeLessThan(20);
});
it.each([['pertama', LIGHT, 10], ['kedua', LIGHT2, 15]] as const)('sinar matahari level %s belum sampai di awal, dan jawabannya sampai', (_, light, turns) => {
  expect([trace(light).done, trace(light).lit.size]).toEqual([false, 0]);
  const todo = answer(light)!;
  expect(todo).toHaveLength(turns);
  expect(trace(light, todo.reduce<readonly string[]>((m, [c, r]) => turn(m, c, r), light.map)).done).toBe(true);
});
it('level kedua geode hanya punya satu jalur yang benar', () => expect(answers(LIGHT2)).toHaveLength(1));
