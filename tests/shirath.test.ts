import { expect, test } from 'vitest';
import { ALONG, hurt } from '../src/content/shirath';
test('ucapan di jembatan berurutan, dan yang jatuh sudah selesai bicara sebelum jatuh', () => {
  for (const list of Object.values(ALONG)) expect(list.map((q) => q.at)).toEqual([...list.map((q) => q.at)].sort());
  expect(ALONG.bad.at(-1)!.at).toBeLessThan((3600 - 760 - 150) / (3600 - 250 - 150));
});
test('Asep minta maaf hanya kalau ada yang disakiti', () => {
  expect([hurt({ 'klub-utang': 'good', 'kubur-rabb': 'bad' }), hurt({ 'kenangan-ibu': 'bad' })]).toEqual([false, true]);
});
