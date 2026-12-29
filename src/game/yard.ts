/**
 * Halaman berpetak berisi barang yang bisa didorong. Aturannya murni, tanpa gambar, supaya tiap teka-teki bisa diuji selalu punya jawaban.
 * Peta: '.' lantai, '#' penghalang tetap, 'o' peti (1-3 = peti yang sejak awal menindih tombol, lihat gerbang.ts), '~' air (peti yang masuk menjadi pijakan).
 */
export interface Cell { c: number; r: number }
export type Step = 'slide' | 'sink';

export class Yard {
  crates: (Cell | null)[] = [];
  private filled = new Set<number>();
  private readonly start: Cell[] = [];
  readonly map: readonly string[];
  private readonly keep: readonly Cell[];
  readonly cols: number;
  readonly rows: number;

  /** `keep` = petak yang tidak boleh ditempati peti, misalnya tempat orang berdiri. */
  constructor(map: readonly string[], keep: readonly Cell[] = []) {
    this.map = map; this.keep = keep;
    this.cols = map[0]!.length; this.rows = map.length;
    map.forEach((row, r) => [...row].forEach((ch, c) => { if ('o123'.includes(ch)) this.start.push({ c, r }); }));
    this.reset();
  }

  reset(): void { this.crates = this.start.map((p) => ({ ...p })); this.filled.clear(); }

  inside(c: number, r: number): boolean { return c >= 0 && r >= 0 && c < this.cols && r < this.rows; }
  wall(c: number, r: number): boolean { return !this.inside(c, r) || this.map[r]![c] === '#'; }
  water(c: number, r: number): boolean { return this.inside(c, r) && this.map[r]![c] === '~' && !this.filled.has(r * this.cols + c); }
  crateAt(c: number, r: number): number { return this.crates.findIndex((p) => p?.c === c && p.r === r); }
  free(c: number, r: number): boolean { return !this.wall(c, r) && !this.water(c, r) && this.crateAt(c, r) < 0; }

  /** Dorong satu petak. Null = tertahan. */
  push(i: number, dc: number, dr: number): Step | null {
    const p = this.crates[i];
    if (!p) return null;
    const c = p.c + dc, r = p.r + dr;
    if (this.wall(c, r) || this.crateAt(c, r) >= 0 || this.keep.some((k) => k.c === c && k.r === r)) return null;
    if (this.water(c, r)) { this.crates[i] = null; this.filled.add(r * this.cols + c); return 'sink'; }
    this.crates[i] = { c, r };
    return 'slide';
  }

  /** Semua petak yang bisa dicapai dari `from` tanpa mendorong apa pun. */
  reach(from: Cell): Set<number> {
    const seen = new Set([from.r * this.cols + from.c]), queue = [from];
    for (const p of queue) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const c = p.c + dc, r = p.r + dr, k = r * this.cols + c;
      if (!seen.has(k) && this.free(c, r)) { seen.add(k); queue.push({ c, r }); }
    }
    return seen;
  }
  open(from: Cell, to: Cell): boolean { return this.reach(from).has(to.r * this.cols + to.c); }

  snapshot(): string { return JSON.stringify([this.crates, [...this.filled]]); }
  restore(s: string): void { const [crates, filled] = JSON.parse(s) as [(Cell | null)[], number[]]; this.crates = crates; this.filled = new Set(filled); }
}

export interface Push { i: number; dc: number; dr: number; stand: Cell }
/** Jawaban dengan dorongan paling sedikit, atau null. `still` = peti yang tidak usah digeser, supaya pencariannya cepat. Dipakai uji otomatis dan alat pencari teka-teki. */
export function solve(yard: Yard, player: Cell, done: (y: Yard, at: Cell) => boolean, limit = 60000, still: (i: number) => boolean = () => false): Push[] | null {
  const first = yard.snapshot(), key = (s: string, reach: Set<number>) => `${[...JSON.parse(s)[0]].map((p: Cell | null) => (p ? p.r * 100 + p.c : -1)).sort().join()}|${JSON.parse(s)[1].sort()}|${Math.min(...reach)}`;
  let queue: { s: string; at: Cell; path: Push[] }[] = [{ s: first, at: player, path: [] }];
  const seen = new Set<string>();
  try {
    for (let n = 0; n < queue.length && n < limit; n++) {
      const { s, at, path } = queue[n]!;
      yard.restore(s);
      if (done(yard, at)) return path;
      const reach = yard.reach(at), count = yard.crates.length;
      for (let i = 0; i < count; i++) for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        yard.restore(s);
        const p = yard.crates[i];
        if (!p || still(i)) continue;
        const stand = { c: p.c - dc, r: p.r - dr };
        if (!yard.inside(stand.c, stand.r) || !reach.has(stand.r * yard.cols + stand.c)) continue;
        const step = yard.push(i, dc, dr);
        if (!step) continue;
        const now = step === 'sink' ? stand : { c: p.c, r: p.r }, after = yard.snapshot(), k = key(after, yard.reach(now));
        if (seen.has(k)) continue;
        seen.add(k); queue.push({ s: after, at: now, path: [...path, { i, dc, dr, stand }] });
      }
    }
    return null;
  } finally { yard.restore(first); queue = []; }
}
