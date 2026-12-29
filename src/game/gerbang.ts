import { Yard, type Cell } from './yard.ts';

/**
 * Labirin bertombol: gerbang (huruf besar) terbuka selama tombol lantainya (huruf kecil yang sama) ditindih batu.
 * Tiap gerbang selebar dua petak. Peta: '.' lantai, '#' dinding, 'o' batu, 1-3 = tombol a-c yang sejak awal sudah ditindih batu. Pintu masuk di tengah bawah, keluar di tengah atas.
 */
export const KEYS = ['a', 'b', 'c'] as const;
export type Key = (typeof KEYS)[number];

/** Tombol di bawah batu: 1 = a, 2 = b, 3 = c. */
export const plate = (ch: string): string => KEYS[+ch - 1] ?? ch;

export class Maze extends Yard {
  readonly from: Cell;
  readonly to: Cell;
  constructor(map: readonly string[]) {
    const c = Math.floor(map[0]!.length / 2), from = { c, r: map.length - 1 }, to = { c, r: 0 };
    super(map, [from, to]); this.from = from; this.to = to;
  }
  at(c: number, r: number): string { return plate(this.map[r]?.[c] ?? '#'); }
  /** Tombolnya sedang ditindih batu. */
  held(k: Key): boolean { return this.crates.some((p) => p && this.at(p.c, p.r) === k); }
  /** Gerbang yang kemasukan batu tertahan, tidak bisa menutup. */
  lifted(k: Key): boolean { return this.held(k) || this.crates.some((p) => p && this.at(p.c, p.r) === k.toUpperCase()); }
  override wall(c: number, r: number): boolean {
    if (super.wall(c, r)) return true;
    const k = KEYS.find((q) => q.toUpperCase() === this.at(c, r));
    return !!k && !this.lifted(k);
  }
  /** Batu yang menindih tombol sejak awal, sebagai contoh cara kerjanya. */
  get sample(): number { return this.crates.findIndex((p) => p && '123'.includes(this.map[p.r]![p.c]!)); }
  /** Orang yang berdiri di `at` bisa berjalan keluar, bukan cuma jalannya terbuka: ia bisa saja terkurung di balik gerbang lain. */
  exits(at: Cell): boolean { return this.open(at, this.to); }
  /** Tujuan berikutnya bagi orang yang berdiri di `at`: menembus gerbang merah dulu kalau jalan keluarnya masih tertutup gerbang hijau. */
  aim(at: Cell): (y: unknown, at: Cell) => boolean {
    const r = this.map.findIndex((q) => q.includes('B')), red = { c: this.map[r]!.indexOf('B'), r };
    return this.at(this.to.c, 0) === 'C' && !this.open(at, red) ? (_, p) => this.open(p, red) : (_, p) => this.exits(p);
  }
  /** Batu yang sudah selesai tugasnya: begitu gerbang merah terbuka, hanya batu di ruang terakhir yang masih perlu digeser. */
  settled(at: Cell): (i: number) => boolean {
    const r = this.map.findIndex((q) => q.includes('B')), red = { c: this.map[r]!.indexOf('B'), r }, room = this.map[r]!.indexOf('A') + 1, done = this.open(at, red);
    return (i) => { const p = this.crates[i]; return done && !!p && (p.r >= r || p.c < this.map[2]!.indexOf('#', room)); };
  }
  get through(): boolean { return this.open(this.from, this.to); }
}

export const CELL = 44, LEFT = 178;
/** Dua labirin selebar aula, dari selatan; `top` = tepi utaranya di peta. Semua gerbang berjejer di satu dinding, menghadap pemain; yang merah menuju ruang terakhir, dan jalan keluarnya ditutup gerbang hijau. Yang biru sudah terbuka sejak awal, tapi batu di tombolnya nanti harus dipakai juga. */
export const MAZES = [
  { top: 2054, map: ['##########CC#########', '##########CC#########', '#......#........#...#', '#......#........#c..#', '#...b..#..o...#.....#', '#......#...#.....#..#', '#......#...#...#....#', '###AA#######BB#######', '###AA#######BB#######', '##..1...............#', '##.....#....#.#.....#', '#........#..#.......#', '#.......o#..........#', '#...................#', '##########.##########', '##########.##########'] },
  { top: 1262, map: ['##########CC#########', '##########CC#########', '########.......#....#', '########..#....#.c..#', '#......#..#.#.......#', '#......#..o...#...#.#', '#....b.#.#.......#..#', '#####AA#####BB#######', '#####AA#####BB#######', '#.............#....##', '#......#....#.#....##', '#........#..#.....o.#', '#...........1.......#', '#...................#', '##########.##########', '##########.##########'] },
] as const;
/** Dinding yang berdiri sendiri digambar sebagai tiang berapi. */
export const alone = (map: readonly string[], c: number, r: number): boolean => map[r]![c] === '#' && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([a, b]) => map[r + b!]?.[c + a!] !== '#' && map[r + b!]?.[c + a!] !== undefined);
