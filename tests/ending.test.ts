import { expect, test } from 'vitest';
import { CLAIMS, leaves, PAGES } from '../src/content/hisab';
import { loads, RESULT, verdict } from '../src/content/mizan';
import { hurt } from '../src/content/shirath';
import { deedsForm, parseSave, type Deed } from '../src/core/store';

/** Penagihan di Hisab, sama dengan `claim` di src/scenes/hisab.ts. */
function settle(d: Record<string, Deed>): { lost: number; burden: number } {
  let lost = 0, burden = 0;
  const good = leaves(d).filter((k) => d[PAGES[k]!.deed] !== 'bad').length, keep = d['kenangan-ibu'] === 'bad' ? 0 : 1;
  for (const c of CLAIMS) if (!c.forgive && c.when.some((id) => d[id] === 'bad')) good - lost > keep ? lost++ : burden++;
  return { lost, burden };
}
const MUST = ['klub-utang', 'klub-bartender'], MAY = ['klub-sunyi', 'klub-pulang', 'klub-telepon', 'klub-pucat'], TALES = ['tetangga', 'anak', 'bos', 'ibu'];
/** Setiap percakapan dan kenangan dengan semua kemungkinan hasilnya; [] = tidak diajak bicara. */
const STEPS: [string, Deed][][][] = [
  ...MUST.map((k): [string, Deed][][] => [[[k, 'good']], [[k, 'bad']]]),
  ...MAY.map((k): [string, Deed][][] => [[], [[k, 'good']], [[k, 'bad']]]),
  ...TALES.map((k) => (['good', 'tried', 'bad'] as const).flatMap((deed) => (['good', 'bad'] as const).map((m): [string, Deed][] => [[`kenangan-${k}`, deed], [`kenangan-${k}-sikap`, m]]))),
];

test('semua kombinasi pilihan berakhir di salah satu ending yang ada', () => {
  const total = STEPS.reduce((n, s) => n * s.length, 1), seen = new Map<string, { n: number; d: Record<string, Deed>; lost: number; burden: number }>();
  let wrong = 0, most = 0;
  for (let i = 0; i < total; i++) {
    const d: Record<string, Deed> = {};
    let r = i;
    for (const s of STEPS) { for (const [k, v] of s[r % s.length]!) d[k] = v; r = Math.floor(r / s.length); }
    const { lost, burden } = settle(d), { items, gone } = loads(d, lost, burden), v = verdict(items), form = deedsForm(d);
    if (!RESULT[v] || gone !== lost || items.at(-1)?.key !== 'ibu' || items.length !== leaves(d).length - lost + burden || (form === 'kumal' && v === 'good') || (!hurt(d) && v !== 'good')) wrong++;
    if (form === 'rapi' && v === 'bad' && lost === 0) wrong++; // dialog SPENT selalu benar: kebaikannya memang ada yang diambil
    most = Math.max(most, items.length);
    const key = `${form}/${v}/${hurt(d) ? 'minta maaf' : 'pulang'}`, was = seen.get(key);
    if (was) was.n++; else seen.set(key, { n: 1, d, lost, burden });
  }
  if ((globalThis as { process?: { env: Record<string, string> } }).process?.env.RINCI) console.log(total, 'paling banyak bola', most, JSON.stringify([...seen].map(([k, v]) => [k, v.n, +((v.n / total) * 100).toFixed(2)])));
  expect(total).toBe(419904);
  expect(wrong).toBe(0);
  expect([...seen.keys()].sort()).toMatchInlineSnapshot(`
    [
      "kumal/bad/minta maaf",
      "kumal/even/minta maaf",
      "rapi/bad/minta maaf",
      "rapi/even/minta maaf",
      "rapi/good/minta maaf",
      "rapi/good/pulang",
    ]
  `);
}, 60000);

test('pilihan apa pun tetap sama setelah disimpan dan dibaca lagi', () => {
  for (const s of STEPS) for (const o of s) { const d = Object.fromEntries(o); expect(parseSave(JSON.stringify({ deeds: d })).deeds).toEqual(d); }
});
