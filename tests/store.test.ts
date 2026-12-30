import { expect, test } from 'vitest';
import { deedsForm, newGame, newGrave, parseSave, record, save } from '../src/core/store';

test('simpanan rusak atau versi lama tetap terbaca', () => {
  expect(parseSave('{rusak').deeds).toEqual({});
  const old = parseSave(JSON.stringify({ chapter: 'mahshar', grave: { correct: 9, total: 10 }, settings: { lang: 'en' } }));
  expect([old.chapter, old.grave, old.settings.lang]).toEqual([null, null, 'en']);
  expect(parseSave(JSON.stringify({ deeds: { a: 'good', b: 'x' } })).deeds).toEqual({ a: 'good' });
});

test('mengulang kubur hanya menghapus jawaban kubur; mulai baru menghapus semuanya', () => {
  record('klub-pucat', 'bad'); record('kubur-rabb', 'good');
  newGrave();
  expect(save.deeds).toEqual({ 'klub-pucat': 'bad' });
  save.knowsMove = true; save.shown = ['dorong'];
  newGame();
  expect([save.deeds, save.chapter, save.knowsMove, save.shown]).toEqual([{}, 'club', true, []]);
  expect(parseSave(JSON.stringify({ shown: ['dorong', 'ngawur', 3] })).shown).toEqual(['dorong']);
  expect(parseSave('{}').shown).toEqual([]);
});

test('wujud amal mengikuti kenangan dan percakapan klub, bukan jawaban kubur', () => {
  const all = (deed: 'good' | 'tried' | 'bad', manner: 'good' | 'bad') => Object.fromEntries(['tetangga', 'anak', 'bos', 'ibu'].flatMap((k) => [[`kenangan-${k}`, deed], [`kenangan-${k}-sikap`, manner]]));
  expect(deedsForm(all('good', 'bad'))).toBe('rapi');
  expect(deedsForm(all('tried', 'good'))).toBe('rapi');
  expect(deedsForm(all('bad', 'good'))).toBe('kumal');
  expect(deedsForm({ ...all('bad', 'bad'), 'kubur-rabb': 'good', 'klub-pucat': 'good' })).toBe('kumal');
  // Percakapan klub ikut menentukan; yang tidak pernah terjadi tidak dihitung.
  const close = { ...all('good', 'good'), 'kenangan-bos': 'bad', 'kenangan-ibu': 'bad', 'kenangan-bos-sikap': 'bad', 'kenangan-ibu-sikap': 'bad' } as const;
  expect(deedsForm({ ...close, 'klub-utang': 'good' })).toBe('rapi');
  expect(deedsForm({ ...close, 'klub-utang': 'good', 'klub-pulang': 'bad' })).toBe('kumal');
  // Dua ditolong, dua diabaikan: sikapnya yang menentukan; kalau seimbang, belum cukup.
  const half = { ...all('good', 'good'), 'kenangan-bos': 'bad', 'kenangan-ibu': 'bad' } as const;
  expect(deedsForm(half)).toBe('rapi');
  expect(deedsForm({ ...half, 'kenangan-bos-sikap': 'bad', 'kenangan-ibu-sikap': 'bad' })).toBe('kumal');
});
