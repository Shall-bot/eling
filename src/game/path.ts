/** Pencari jalan untuk ketuk-untuk-jalan. Dipakai semua alam: beri ukuran peta dan fungsi "terhalang". */
export interface Point { x: number; y: number }
export type Blocked = (x: number, y: number) => boolean;

const CELL = 6;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

export class Walker {
  private readonly cols: number;
  private readonly rows: number;
  private wall!: Uint8Array;
  /** Naik tiap kali halangannya dibaca ulang. */
  version = 0;

  constructor(width: number, height: number, private readonly blocked: Blocked) {
    this.cols = Math.floor(width / CELL);
    this.rows = Math.floor(height / CELL);
    this.refresh();
  }

  /** Baca ulang halangannya, setelah ada barang yang pindah. */
  refresh(): void {
    this.version++;
    this.wall = Uint8Array.from({ length: this.cols * this.rows }, (_, i) => (this.blocked(this.at(i).x, this.at(i).y) ? 1 : 0));
  }

  private at(i: number): Point { return { x: (i % this.cols) * CELL + CELL / 2, y: Math.floor(i / this.cols) * CELL + CELL / 2 }; }

  /** Lantai untuk peta kecil: sela sempit di tempat terkurung dibuang, dan halangan kecil seperti orang tidak melubanginya. `drawn` = halangan yang digambar. */
  floor(drawn: Blocked = this.blocked): { open: boolean[]; cols: number; rows: number; cell: number } {
    const { cols, rows } = this, open = Array.from(this.wall, (_, i) => !drawn(this.at(i).x, this.at(i).y)), seen = new Uint8Array(open.length);
    for (let s = 0; s < open.length; s++) {
      if (seen[s]) continue;
      const kind = open[s]!, group = [s]; seen[s] = 1;
      for (let q = 0; q < group.length; q++) {
        const i = group[q]!, c = i % cols, r = Math.floor(i / cols);
        for (const [cc, rr] of [[c - 1, r], [c + 1, r], [c, r - 1], [c, r + 1]] as const) {
          const j = rr * cols + cc;
          if (cc >= 0 && cc < cols && rr >= 0 && rr < rows && !seen[j] && open[j] === kind) { seen[j] = 1; group.push(j); }
        }
      }
      if (group.length * CELL * CELL < 700) for (const i of group) open[i] = !kind;
    }
    return { open, cols, rows, cell: CELL };
  }

  /** Garis lurus tanpa halangan. */
  clear(a: Point, b: Point): boolean {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 1.5);
    for (let i = 1; i <= n; i++) if (this.blocked(a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n)) return false;
    return true;
  }

  /** Jalan ke titik terdekat yang bisa dicapai dari `to`. */
  to(from: Point, to: Point): Point[] {
    if (!this.blocked(to.x, to.y) && this.clear(from, to)) return [to];
    const { cost, prev } = this.flood(from);
    let best = -1, d0 = Infinity;
    for (let i = 0; i < cost.length; i++) {
      if (cost[i] === Infinity) continue;
      const p = this.at(i), d = Math.hypot(p.x - to.x, p.y - to.y);
      if (d < d0 - 0.01 || (d < d0 + 0.01 && cost[i]! < cost[best]!)) { d0 = d; best = i; }
    }
    if (best < 0) return [];
    const end = this.at(best);
    return this.trace(from, best, prev, !this.blocked(to.x, to.y) && this.clear(end, to) ? to : null);
  }

  /** Jalan terpendek ke tempat mana pun yang memenuhi `good`, misalnya cukup dekat untuk bicara. Null bila tidak ada. */
  near(from: Point, good: (p: Point) => boolean): Point[] | null {
    if (good(from)) return [];
    const { cost, prev } = this.flood(from);
    let best = -1;
    for (let i = 0; i < cost.length; i++) if (cost[i] !== Infinity && (best < 0 || cost[i]! < cost[best]!) && good(this.at(i))) best = i;
    return best < 0 ? null : this.trace(from, best, prev, null);
  }

  private start(from: Point): number {
    let best = -1, d0 = Infinity;
    const cx = Math.floor(from.x / CELL), cy = Math.floor(from.y / CELL), R = 5;
    for (let y = Math.max(0, cy - R); y <= Math.min(this.rows - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(this.cols - 1, cx + R); x++) {
      const i = y * this.cols + x;
      if (this.wall[i]) continue;
      const p = this.at(i), d = Math.hypot(p.x - from.x, p.y - from.y);
      if (d < d0 && (d < CELL * 0.8 || this.clear(from, p))) { d0 = d; best = i; }
    }
    return best;
  }

  private flood(from: Point): { cost: Float64Array; prev: Int32Array } {
    const cost = new Float64Array(this.wall.length).fill(Infinity), prev = new Int32Array(this.wall.length).fill(-1);
    const s = this.start(from);
    if (s < 0) return { cost, prev };
    // Ongkos langkah hanya 10 atau 14, jadi antrean per ongkos sudah cukup.
    const queue: number[][] = [[s]];
    cost[s] = 0;
    for (let c = 0; c < queue.length; c++) for (const i of queue[c] ?? []) {
      if (cost[i] !== c) continue;
      const x = i % this.cols, y = Math.floor(i / this.cols);
      for (const [dx, dy] of DIRS) {
        const nx = x + dx, ny = y + dy, j = ny * this.cols + nx;
        if (nx < 0 || ny < 0 || nx >= this.cols || ny >= this.rows || this.wall[j]) continue;
        if (dx && dy && (this.wall[y * this.cols + nx] || this.wall[ny * this.cols + x])) continue;
        const n = c + (dx && dy ? 14 : 10);
        if (n < cost[j]!) { cost[j] = n; prev[j] = i; (queue[n] ??= []).push(j); }
      }
    }
    return { cost, prev };
  }

  /** Rute petak diluruskan supaya jalannya tidak patah-patah. */
  private trace(from: Point, end: number, prev: Int32Array, last: Point | null): Point[] {
    const cells: Point[] = last ? [last] : [];
    for (let i = end; i >= 0; i = prev[i]!) cells.unshift(this.at(i));
    const out: Point[] = [];
    let a = from, i = 0;
    while (i < cells.length) {
      let j = cells.length - 1;
      while (j > i && !this.clear(a, cells[j]!)) j--;
      a = cells[j]!; out.push(a); i = j + 1;
    }
    return out;
  }
}
