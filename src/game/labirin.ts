import Phaser from 'phaser';
import { sfx } from '../core/audio';
import type { L } from '../core/i18n';
import { alone, CELL, KEYS, LEFT, Maze, MAZES, type Key, plate } from './gerbang';
import type { Point } from './path';
import { World } from './world';
import { solve, type Cell } from './yard';

/** Tinggi dinding di atas petaknya, dan banyaknya gambar gerbang dari tertutup sampai masuk ke lantai. */
const RAISE = 10, SUNK = 5, WIDE = CELL * 21, GLOW: Record<Key, number> = { a: 0x86a8c4, b: 0xc88a80, c: 0x9cba86 };
/** Berapa kali diulang sebelum petunjuk ditawarkan. */
const PATIENCE = 5;
interface Gate { k: Key; s: Phaser.GameObjects.Sprite; foot: number; frame: number; up: boolean }
interface Button { k: Key; s: Phaser.GameObjects.Image; light: Phaser.GameObjects.Ellipse; at: Cell }
interface Level { m: Maze; top: number; rocks: Phaser.GameObjects.Image[]; gates: Gate[]; buttons: Button[] }
export interface MazeWords { redo: L; light: L; stuck: L }

/** Lorong berisi labirin: dorong batu ke tombol lantai supaya gerbang sewarna terbuka. Aturannya di gerbang.ts. */
export abstract class Labirin extends World {
  protected levels: Level[] = [];
  private sliding = false;
  private hold = 0;
  private redone = 0;
  private felt = false;
  private arrow!: Phaser.GameObjects.Triangle;
  protected abstract readonly words: MazeWords;

  protected layMaze(): void {
    this.levels = MAZES.map(({ map, top }, n) => {
      const m = new Maze(map), gates: Gate[] = [], buttons: Button[] = [];
      map.forEach((row, r) => {
        this.add.image(0, top + r * CELL - RAISE, 'labirin', n * map.length + r).setOrigin(0).setDepth(top + r * CELL + CELL - 1);
        [...row].map(plate).forEach((ch, c) => {
          const i = KEYS.findIndex((k) => k === ch.toLowerCase()), k = KEYS[i], x = LEFT + c * CELL, y = top + r * CELL;
          if (alone(map, c, r)) this.brazier(x + CELL / 2, y + CELL);
          if (!k) return;
          if (ch === k) buttons.push({ k, at: { c, r }, light: this.add.ellipse(x + CELL / 2, y + 22, 96, 70, GLOW[k], 0.26).setDepth(-11).setVisible(false), s: this.add.image(x + CELL / 2, y + CELL / 2, 'tombol', i * 2).setDepth(-10) });
          else if (map[r + 1]![c] !== map[r]![c] && map[r]![c - 1] !== map[r]![c]) gates.push({ // pintunya setebal dan selebar dua petak, digambar dari petak kiri bawah
            k, foot: y + CELL - 1, frame: 0, up: false, s: this.add.sprite(x + CELL, y + CELL, 'gerbang', i * (SUNK + 1)).setOrigin(0.5, 1) });
        });
      });
      return { m, top, gates, buttons, rocks: m.crates.map(() => this.add.image(0, 0, 'batu-dorong').setOrigin(0.5, 43 / 48)) };
    });
    this.arrow = this.add.triangle(0, 0, 0, 0, 0, 14, 11, 7, 0xffd675).setStrokeStyle(2, 0x2a1c10).setDepth(9000).setVisible(false);
  }

  private brazier(x: number, y: number): void {
    if (!this.anims.exists('api')) this.anims.create({ key: 'api', frames: 'api', frameRate: 11, repeat: -1 });
    this.add.image(x, y, 'cahaya-api').setDisplaySize(225, 130).setBlendMode('ADD').setDepth(-9);
    this.add.image(x, y - 1, 'tiang-api').setOrigin(0.5, 1).setDepth(y - 1);
    const f = this.add.sprite(x, y - 44, 'api').setOrigin(0.5, 1).setScale(1.5).setDepth(y); if (!this.calm) f.play({ key: 'api', startFrame: x % 8 });
  }
  /** Gerbang dan tombol satu warna di labirin ke-`n`, untuk ditunjuk kamera. */
  protected sight(n: number, k: Key): { gate: Point; button: Point } {
    const l = this.levels[n]!, g = l.gates.find((q) => q.k === k)!;
    return { gate: { x: g.s.x, y: g.foot }, button: this.spot(l, l.buttons.find((q) => q.k === k)!.at) };
  }

  protected resetMaze(): void { this.levels.forEach((l) => this.restack(l)); this.redone = 0; this.felt = false; }
  private restack(l: Level): void {
    l.m.reset(); this.sliding = false; this.hold = 0;
    l.rocks.forEach((s, i) => { this.tweens.killTweensOf(s); this.put(l, s, l.m.crates[i]!); });
    l.gates.forEach((g) => { g.frame = 0; }); this.sense(l, true);
    this.arrow.setVisible(false); this.hud.redo(null);
  }
  private put(l: Level, s: Phaser.GameObjects.Image, p: Cell): void { const y = l.top + p.r * CELL + CELL - 8; s.setPosition(LEFT + p.c * CELL + CELL / 2, y).setDepth(y); }

  /** Tombol dan gerbang menyesuaikan letak batu. */
  private sense(l: Level, quiet = false): void {
    let moved = false;
    for (const b of l.buttons) { const on = l.m.held(b.k); b.s.setFrame(KEYS.indexOf(b.k) * 2 + (on ? 1 : 0)); b.light.setVisible(on); }
    for (const g of l.gates) { const up = l.m.lifted(g.k); if (up !== g.up) moved = true; g.up = up; if (quiet) this.show(g); }
    this.walker?.refresh();
    if (moved && !quiet) { sfx('nyala'); }
  }
  private show(g: Gate): void { const f = Math.round(g.frame); g.s.setFrame(KEYS.indexOf(g.k) * (SUNK + 1) + f).setDepth(g.foot + 0.5); }

  protected levelAt(y: number): Level | null { return this.levels.find((l) => y >= l.top && y < l.top + l.m.rows * CELL) ?? null; }
  private spot(l: Level, p: Cell): Point { return { x: LEFT + p.c * CELL + CELL / 2, y: l.top + p.r * CELL + 30 }; }
  private cell(l: Level, x: number, y: number): Cell { return { c: Math.floor((x - LEFT) / CELL), r: Math.floor((y - l.top) / CELL) }; }
  private here(l: Level): Cell { return this.cell(l, this.pos.x, this.pos.y - 2); }

  /** Untuk peta kecil: ukuran benda yang sebenarnya, tanpa jarak kaki Asep. */
  protected mazeDrawn(x: number, y: number): boolean {
    const l = this.levelAt(y); if (!l) return false;
    const { c, r } = this.cell(l, x, y), dx = Math.abs(x - (LEFT + c * CELL + CELL / 2)), up = l.top + (r + 1) * CELL - y;
    if (l.m.inside(c, r) && alone(l.m.map, c, r)) return dx < 20 && up < 30;
    return l.m.wall(c, r) || (l.m.crateAt(c, r) >= 0 && dx < 15 && up > 8 && up < 38);
  }

  protected mazeBlocks(x: number, y: number): boolean {
    if (x < 30 || x > this.W - 30) return true;
    for (const px of [x - 7, x + 7]) for (const py of [y - 5, y]) { const l = this.levelAt(py); if (!l) continue; const { c, r } = this.cell(l, px, py); if (!l.m.free(c, r)) return true; }
    return false;
  }

  /** Menabrak batu mendorongnya; menabrak sudut menggeser Asep pelan supaya masuk ke celahnya. */
  protected override bumped(dx: number, dy: number, dt: number): void {
    if (this.sliding) return;
    const tx = this.pos.x + dx * 10, ty = this.pos.y - 2.5 + dy * 6, l = this.levelAt(ty); if (!l) return;
    const { c, r } = this.cell(l, tx, ty), i = l.m.crateAt(c, r);
    if (i >= 0) { this.lean(dx, dy); if ((this.hold += dt * 1.5) > 0.2) this.shove(l, i, dx, dy); return; }
    if (!l.m.free(c, r)) return;
    const mid = this.spot(l, { c, r }), k = 70 * dt;
    const x = dy ? this.pos.x + Phaser.Math.Clamp(mid.x - this.pos.x, -k, k) : this.pos.x, y = dx ? this.pos.y + Phaser.Math.Clamp(mid.y - this.pos.y, -k, k) : this.pos.y;
    if (!this.blocked(x, y)) this.pos = { x, y };
  }

  /** Ketuk batu: Asep ke sisi terdekatnya lalu mendorongnya menjauh. */
  protected tapRock(p: Point): boolean {
    const l = this.levelAt(p.y); if (!l) return false;
    const { c, r } = this.cell(l, p.x, p.y), i = l.m.crateAt(c, r);
    if (i < 0 || this.sliding) return i >= 0;
    if (this.levelAt(this.pos.y) !== l) return false;
    const mid = this.spot(l, { c, r }), dx = mid.x - this.pos.x, dy = mid.y - this.pos.y, reach = l.m.reach(this.here(l));
    const ways = ([[Math.sign(dx), 0, Math.abs(dx)], [0, Math.sign(dy), Math.abs(dy)]] as const).filter((w) => w[2] > 12).sort((a, b) => b[2] - a[2]);
    for (const [dc, dr] of ways) {
      const stand = { c: c - dc, r: r - dr }, before = l.m.snapshot(), can = l.m.push(i, dc, dr);
      l.m.restore(before);
      if (!can || !l.m.inside(stand.c, stand.r) || !reach.has(stand.r * l.m.cols + stand.c)) continue;
      this.goThen(this.spot(l, stand), () => { const h = this.here(l); if (h.c === stand.c && h.r === stand.r) this.shove(l, i, dc, dr); });
      return true;
    }
    return false;
  }

  protected override layer(): number {
    const l = this.levelAt(this.pos.y); if (!l) return this.pos.y;
    return this.overBeside(l.rocks.map((s) => ({ depth: s.depth, mid: s.x, row: this.cell(l, s.x, s.y).r })), CELL, this.here(l).r);
  }

  protected override pushes(): boolean { return this.sliding; }

  private shove(l: Level, i: number, dc: number, dr: number): void {
    const was = l.m.crates[i]!; this.hold = 0;
    if (!l.m.push(i, dc, dr)) return;
    const rock = l.rocks[i]!, y = l.top + (was.r + dr) * CELL + CELL - 8;
    this.sliding = true; this.arrow.setVisible(false); this.walker.refresh(); sfx('geser'); this.lean(dc, dr, 440);
    // Asep maju bersama batunya, di lajur petak itu supaya tidak menyangkut di sudut sebelahnya.
    const lane = (v: number, o: number, k: number, lo: number, hi: number) => Phaser.Math.Clamp(v, o + k * CELL + lo, o + k * CELL + hi);
    this.tweens.add({ targets: this.pos, x: dc ? this.pos.x + dc * CELL : lane(this.pos.x, LEFT, was.c, 7.1, CELL - 7.1), y: dr ? this.pos.y + dr * CELL : lane(this.pos.y, l.top, was.r, 5.1, CELL - 0.1), duration: 360 });
    this.hud.redo(() => this.redo(), this.words.redo);
    rock.setDepth(Math.max(rock.depth, y));
    this.tweens.add({ targets: rock, x: LEFT + (was.c + dc) * CELL + CELL / 2, y, duration: 360, onComplete: () => { rock.setDepth(y); this.sliding = false; this.sense(l); } });
  }

  /** Ulangi labirin yang sedang dihadapi saja. */
  private redo(): void {
    const l = this.levelAt(this.pos.y) ?? this.levels.find((q) => q.top < this.pos.y); if (!l || this.busy || this.sliding) return;
    this.halt(); this.pos = { x: LEFT + WIDE / 2, y: l.top + l.m.rows * CELL + 18 }; this.stand(); this.restack(l);
    if (++this.redone >= PATIENCE) this.hud.hint(() => { if (!this.busy && !this.sliding) this.point(); });
  }
  protected fresh(): void { this.redone = 0; this.arrow.setVisible(false); this.hud.hint(null); this.hud.redo(null); }

  /** Tandai dorongan berikutnya. */
  private point(): void {
    const l = this.levelAt(this.pos.y) ?? this.levels.find((q) => q.top < this.pos.y); if (!l || l.m.exits(l.m.inside(this.here(l).c, this.here(l).r) ? this.here(l) : l.m.from)) return;
    const h = this.here(l), at = l.m.inside(h.c, h.r) ? h : l.m.from, next = solve(l.m, at, l.m.aim(at), 20000, l.m.settled(at))?.[0], p = next && l.m.crates[next.i];
    if (!next || !p) return this.hud.murmur(this.words.stuck);
    this.arrow.setPosition(LEFT + p.c * CELL + CELL / 2 + next.dc * 4, l.top + p.r * CELL + 14 + next.dr * 4).setAngle(next.dc ? (next.dc > 0 ? 0 : 180) : next.dr > 0 ? 90 : -90).setVisible(true);
  }

  protected mazeFrame(time: number, dt: number): void {
    this.hold = Math.max(0, this.hold - dt * 0.5);
    if (!this.calm) this.arrow.setAlpha(0.7 + 0.3 * Math.sin(time / 160));
    for (const g of this.levels.flatMap((l) => l.gates)) { const to = g.up ? SUNK : 0; if (g.frame === to) continue; g.frame = to > g.frame ? Math.min(to, g.frame + dt * 11) : Math.max(to, g.frame - dt * 18); this.show(g); }
    // Asep sendiri kurang berat: diberitahukan sekali saat ia menginjak tombolnya.
    if (this.felt || this.busy || this.sliding) return;
    const l = this.levelAt(this.pos.y), h = l && this.here(l);
    if (l && h && l.buttons.some((b) => b.at.c === h.c && b.at.r === h.r && !l.m.held(b.k))) { this.felt = true; this.hud.murmur(this.words.light); }
  }
}
