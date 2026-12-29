import type { Point } from './path';

type Box = readonly [number, number, number, number];
/** Obor. `short` = hanya menyala BURN detik. */
export interface Torch extends Point { readonly short?: true }
/** Lorong yang ditiup angin berkala; `lag` menggeser waktunya supaya tidak serempak. */
export interface Gust { readonly box: Box; readonly lag: number }
export interface Hall {
  /** Kaki sekat di utaranya; pintunya di tengah. */
  readonly door: number;
  readonly fire: Point; readonly rest: Point; readonly torches: readonly Torch[]; readonly shelves: readonly Box[]; readonly gusts: readonly Gust[];
}

/** Ukuran ruangan, kaki altar kitab, dan sela pintunya. */
export const WIDE = 1280, TALL = 2850, LECTERN = 620, DOOR = [600, 680] as const;
/** Lama api di obor tangan selama dibawa, lama obor yang cepat padam, dan jarak menyentuhnya. */
export const FUEL = 8, BURN = 15, TOUCH = 34;
const BLOW = 1.7, LULL = 2.3;

/** Tinggi rak dan sekat beserta bidang atasnya (tools/aset_teka.py). Asep boleh berdiri sampai 12 piksel di balik puncaknya, jadi ia tidak pernah hilang di belakangnya. */
export const SHELF = 122;
const BACK = SHELF - 12;
const shelf = (a: number, c: number, foot: number): Box => [a, foot - BACK + 2, c, foot];

/** Ruang berobor di selatan kitab: yang pertama dekat pintu masuk, yang kedua lebih dalam. Di ruang kedua empat mangkuk retak ada di dua sisi: harus dituntaskan satu sisi dulu sambil berlari, bolak-balik pasti keburu padam (dihitung di tests/teka.test.ts). `rest` = tempat obor tangannya menunggu. */
export const HALLS_LIT: readonly Hall[] = [
  { door: 2290, fire: { x: 130, y: 2800 }, rest: { x: 215, y: 2806 }, torches: [{ x: 590, y: 2522 }, { x: 1140, y: 2790 }, { x: 1000, y: 2324 }],
    shelves: [shelf(270, 930, 2690), shelf(540, 1200, 2490)], gusts: [] },
  { door: 1700, fire: { x: 725, y: 2150 }, rest: { x: 800, y: 2154 }, torches: [{ x: 130, y: 2140 }, { x: 610, y: 1850 }, { x: 1160, y: 2140 }, { x: 110, y: 1738, short: true }, { x: 130, y: 1945, short: true }, { x: 1160, y: 1738, short: true }, { x: 1150, y: 1945, short: true }],
    shelves: [shelf(210, 630, 2100), shelf(830, 1040, 2100), shelf(210, 530, 1900), shelf(690, 990, 1900)],
    gusts: [{ box: [391, 2100, 521, 2190], lag: 0 }, { box: [391, 1900, 521, 1978], lag: 1.9 }, { box: [811, 1900, 941, 1978], lag: 0.7 }, { box: [241, 1700, 371, 1778], lag: 2.8 }, { box: [781, 1700, 911, 1778], lag: 1.2 }] },
];
/** Lorong panjang dari pintu terakhir ke kitab: rak di kiri dan kanan, dengan obor yang menyala sendiri saat dilewati. */
const ROWS = [1560, 1360, 1160, 960] as const;
export const AISLE = { shelves: ROWS.flatMap((y) => [shelf(120, 480, y), shelf(800, 1160, y)]), torches: ROWS.flatMap((y) => [{ x: 528, y: y + 4 }, { x: 752, y: y + 4 }]) };

/** Letak dua kipasnya: mengisi dua petak rak yang bersebelahan (tiap petak 60 piksel dari tepi kiri raknya). */
export const fanAt = (g: Gust): number[] => [-30, 30].map((d) => (g.box[0] + g.box[2]) / 2 + d);
/** Apakah anginnya sedang bertiup pada detik itu. */
export const blowing = (g: Gust, time: number): boolean => (time + g.lag) % (BLOW + LULL) >= LULL;
/** Sebentar lagi bertiup, supaya pemain sempat bersiap. */
export const rising = (g: Gust, time: number): boolean => { const t = (time + g.lag) % (BLOW + LULL); return t > LULL - 0.45 && t < LULL; };
export const inside = ([a, b, c, d]: Box, p: Point): boolean => p.x > a && p.x < c && p.y > b && p.y < d;

const post = (x: number, y: number, p: Point, r: number) => Math.hypot(x - p.x, (y - p.y) * 1.6) < r;
/** Rak dan sekat yang menghalangi; `open` = pintu ruang mana saja yang sudah terbuka. */
export function walled(x: number, y: number, open: readonly boolean[]): boolean {
  const by = ([a, b, c, d]: Box) => x > a - 9 && x < c + 9 && y > b - 2 && y < d + 6;
  return AISLE.shelves.some(by) || AISLE.torches.some((t) => post(x, y, t, 21)) || HALLS_LIT.some((h, i) => (y > h.door - BACK && y < h.door + 6 && (!open[i] || x < DOOR[0] + 8 || x > DOOR[1] - 8))
    || h.shelves.some(by) || post(x, y, h.fire, 17) || h.torches.some((t) => post(x, y, t, 21)));
}
const posts = [...AISLE.torches, ...HALLS_LIT.flatMap((h) => [h.fire, ...h.torches])];
/** Rak, sekat, dan tiang api sebesar gambarnya, untuk peta kecil. */
export function solid(x: number, y: number, open: readonly boolean[]): boolean {
  return posts.some((p) => Math.abs(x - p.x) < 22 && y > p.y - 40 && y < p.y + 5) || [...AISLE.shelves, ...HALLS_LIT.flatMap((h) => h.shelves)].some(([a, , c, d]) => x > a && x < c && y > d - SHELF && y < d) || HALLS_LIT.some((h, i) => y > h.door - SHELF && y < h.door && (!open[i] || x < DOOR[0] || x > DOOR[1]));
}
