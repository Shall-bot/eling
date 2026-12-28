import { expect, test } from 'vitest';
import { loads, verdict } from '../src/content/mizan';
import { deedsForm, type Deed } from '../src/core/store';

const KEYS = ['klub-utang', 'klub-bartender', 'klub-sunyi', 'klub-pulang', 'klub-telepon', 'klub-pucat'], TALES = ['tetangga', 'anak', 'bos', 'ibu'];
const make = (talk: Deed, deed: Deed, manner: Deed): Record<string, Deed> => Object.fromEntries([...KEYS.map((k) => [k, talk]), ...TALES.flatMap((k) => [[`kenangan-${k}`, deed], [`kenangan-${k}-sikap`, manner]])]);

test('tanpa penagih, timbangan sejalan dengan wujud amal; Ibu selalu terakhir', () => {
  for (const talk of ['good', 'bad'] as const) for (const deed of ['good', 'tried', 'bad'] as const) for (const manner of ['good', 'bad'] as const) {
    const d = make(talk, deed, manner), { items } = loads(d, 0, 0);
    expect(verdict(items) === 'good').toBe(deedsForm(d) === 'rapi');
    expect(items.at(-1)!.key).toBe('ibu');
  }
});
test('kebaikan yang diambil hilang, dosa penagih ikut ditimbang, dan soal Ibu tidak pernah diambil', () => {
  const d = make('good', 'good', 'good'), r = loads(d, 2, 3);
  expect([r.gone, r.items.length, r.items.filter((i) => i.key === null).length]).toEqual([2, 11, 3]);
  expect(loads(d, 99, 0).items.map((i) => i.key)).toEqual(['ibu']);
  expect(verdict([{ key: 'anak', good: true, weight: 1 }, { key: null, good: false, weight: 1 }])).toBe('even');
});
