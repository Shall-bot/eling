import Phaser from 'phaser';
import { sfx } from '../core/audio';
import { K } from '../content/kenangan';
import { Memory } from './memory';
import type { Point } from './path';
import type { Npc } from './world';
import { solve, Yard, type Cell } from './yard';

const CELL = 30, OX = 90, OY = 156;
/** Detik tanpa dorongan sebelum panah petunjuk muncul sendiri. */
const PATIENCE = 32;

export interface Layout { map: string[]; from: Cell; to: Cell }
/** Kenangan yang jalannya dibuka dengan mendorong peti: jalan menabrak peti, atau ketuk petinya. */
export abstract class Pushing extends Memory {
  protected override readonly kind = 'dorong';
  protected yard!: Yard;
  private boxes: Phaser.GameObjects.Image[] = [];
  private arrow!: Phaser.GameObjects.Triangle;
  private sliding = false;
  private hold = 0;
  private idle = 0;
  protected readonly begin: Point = { x: 172, y: 262 };
  protected abstract readonly layout: Layout;
  protected abstract readonly tint: number;

  protected override build(): void {
    super.build();
    const { map, from, to } = this.layout;
    this.yard = new Yard(map, [from, to]);
    map.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') this.add.image(OX + c * CELL, OY + r * CELL, 'genteng').setOrigin(0).setDepth(OY + r * CELL + 26).setTint(this.tint); }));
    this.boxes = this.yard.crates.map(() => this.add.image(0, 0, 'peti').setOrigin(0).setTint(this.tint));
    this.arrow = this.add.triangle(0, 0, 0, 0, 0, 14, 11, 7, 0xffd675).setStrokeStyle(2, 0x2a1c10).setDepth(9000).setVisible(false);
  }

  protected override reset(): void {
    super.reset();
    this.pos = { ...this.begin };
    this.restack();
  }

  private restack(): void {
    this.yard.reset(); this.walker.refresh();
    this.boxes.forEach((b, i) => { const p = this.yard.crates[i]!; this.tweens.killTweensOf(b); b.setPosition(OX + p.c * CELL, OY + p.r * CELL).setTint(this.tint).setCrop().setDepth(OY + p.r * CELL + 26); });
    Object.assign(this, { sliding: false, hold: 0, idle: 0 });
    this.arrow.setVisible(false); this.hud.redo(null);
  }

  private redo(): void {
    if (this.busy || this.sliding) return;
    this.halt(); this.pos = { ...this.begin }; this.restack();
  }

  /** Peti yang paling dekat dengan Asep. */
  protected crate(): readonly [Point, number] { const c = this.yard.crates.flatMap((p) => p ? [this.spot(p)] : []).sort((a, b) => Math.hypot(a.x - this.pos.x, a.y - this.pos.y) - Math.hypot(b.x - this.pos.x, b.y - this.pos.y))[0]!; return [c, 30]; }
  protected spot(p: Cell): Point { return { x: OX + p.c * CELL + 15, y: OY + p.r * CELL + 20 }; }
  private cellAt(x: number, y: number): Cell { return { c: Math.floor((x - OX) / CELL), r: Math.floor((y - OY) / CELL) }; }
  private here(): Cell { const p = this.cellAt(this.pos.x, this.pos.y - 2); return { c: Phaser.Math.Clamp(p.c, 0, this.yard.cols - 1), r: Phaser.Math.Clamp(p.r, 0, this.yard.rows - 1) }; }

  /** Di peta kecil benda tampak sebesar aslinya, tanpa jarak badan Asep. */
  protected override drawn(x: number, y: number): boolean { return this.blocked(x, y, 0); }
  protected blocked(x: number, y: number, fat = 7): boolean {
    if (x < 12 || x > this.W - 12 || y < 164 || y > 303) return true;
    for (const px of [x - fat, x + fat]) for (const py of [y - fat * 0.7, y]) { const { c, r } = this.cellAt(px, py); if (this.yard.inside(c, r) && !this.yard.free(c, r)) return true; }
    return false;
  }

  /** Menabrak peti mendorongnya; menabrak sudut menggeser Asep pelan supaya masuk ke celahnya. */
  protected override bumped(dx: number, dy: number, dt: number): void {
    if (this.sliding) return;
    const { c, r } = this.cellAt(this.pos.x + dx * 10, this.pos.y - 2.5 + dy * 6), i = this.yard.crateAt(c, r);
    if (i >= 0) { this.lean(dx, dy); if ((this.hold += dt * 1.5) > 0.2) this.shove(i, dx, dy); return; }
    if (this.yard.inside(c, r) && !this.yard.free(c, r)) return;
    const mid = this.spot({ c, r }), k = 70 * dt;
    const x = dy ? this.pos.x + Phaser.Math.Clamp(mid.x - this.pos.x, -k, k) : this.pos.x, y = dx ? this.pos.y + Phaser.Math.Clamp(mid.y - this.pos.y, -k, k) : this.pos.y;
    if (!this.blocked(x, y)) this.pos = { x, y };
  }

  /** Ketuk peti: Asep ke sisi terdekatnya lalu mendorongnya satu petak menjauh. */
  protected override tapThing(p: Point): boolean {
    const { c, r } = this.cellAt(p.x, p.y), i = this.yard.crateAt(c, r);
    if (i < 0 || this.sliding) return i >= 0;
    const mid = { x: OX + c * CELL + 15, y: OY + r * CELL + 15 }, dx = mid.x - this.pos.x, dy = mid.y - (this.pos.y - 2), reach = this.yard.reach(this.here());
    const ways = ([[Math.sign(dx), 0, Math.abs(dx)], [0, Math.sign(dy), Math.abs(dy)]] as const).filter((w) => w[2] > 12).sort((a, b) => b[2] - a[2]);
    for (const [dc, dr] of ways) {
      const stand = { c: c - dc, r: r - dr }, before = this.yard.snapshot(), can = this.yard.push(i, dc, dr);
      this.yard.restore(before);
      if (!can || !this.yard.inside(stand.c, stand.r) || !reach.has(stand.r * this.yard.cols + stand.c)) continue;
      this.goThen(this.spot(stand), () => { const h = this.here(); if (h.c === stand.c && h.r === stand.r) { this.shove(i, dc, dr); } });
      return true;
    }
    return false;
  }

  protected override layer(): number {
    return this.overBeside(this.boxes.map((b) => ({ depth: b.depth, mid: b.x + CELL / 2, row: Math.floor((b.y - OY + 1) / CELL) })), CELL, Math.floor((this.pos.y - OY) / CELL));
  }

  protected override pushes(): boolean { return this.sliding; }

  private shove(i: number, dc: number, dr: number): void {
    const was = this.yard.crates[i]!, how = this.yard.push(i, dc, dr), box = this.boxes[i]!;
    this.hold = 0;
    if (!how) return;
    const to = { c: was.c + dc, r: was.r + dr }, y = OY + to.r * CELL;
    this.sliding = true; this.idle = 0; this.arrow.setVisible(false);
    this.walker.refresh(); sfx('geser');
    // Asep maju bersama petinya, di lajur petak itu supaya tidak menyangkut di sudut sebelahnya.
    const lane = (v: number, o: number, k: number, lo: number, hi: number) => Phaser.Math.Clamp(v, o + k * CELL + lo, o + k * CELL + hi);
    this.lean(dc, dr, 420);
    this.tweens.add({ targets: this.pos, x: dc ? this.pos.x + dc * CELL : lane(this.pos.x, OX, was.c, 7.1, 22.9), y: dr ? this.pos.y + dr * CELL : lane(this.pos.y, OY, was.r, 5.1, 29.9), duration: 340 });
    this.hud.redo(() => this.redo());
    box.setDepth(Math.max(box.depth, y + 26));
    this.tweens.add({ targets: box, x: OX + to.c * CELL, y, duration: 340, onComplete: () => {
      if (how === 'sink') { sfx('cebur'); box.setDepth(-7).setCrop(0, 0, 30, 25).setY(y + 5).setTint(Phaser.Display.Color.IntegerToColor(this.tint).darken(18).color); }
      else box.setDepth(y + 26);
      this.sliding = false;
      if (this.yard.open(this.layout.from, this.layout.to) && !this.busy) this.run(this.end('good', () => this.across()));
    } });
  }

  /** Jalannya terbuka: orangnya lewat. */
  protected abstract across(): Promise<void>;

  /** Tandai dorongan berikutnya. False = susunannya sudah tidak bisa selesai. */
  private point(): boolean {
    const { from, to } = this.layout, path = solve(this.yard, this.here(), (y) => y.open(from, to), 6000);
    const next = path?.[0], at = next && this.yard.crates[next.i];
    if (!next || !at) return false;
    this.arrow.setPosition(OX + at.c * CELL + 15 + next.dc * 4, OY + at.r * CELL + 15 + next.dr * 4).setAngle(next.dc ? (next.dc > 0 ? 0 : 180) : next.dr > 0 ? 90 : -90).setVisible(true);
    return true;
  }

  protected override async meet(n: Npc): Promise<void> {
    this.stand();
    if (n.who === 'teman') return this.tempt();
    // Bicara dengan orangnya = minta petunjuk; pilihan susun ulang ada di sini supaya stik dan keyboard juga bisa.
    const can = this.point();
    if (await this.step(this.ask({ who: this.host, text: can ? K.how : K.stuck }, [K.goOn, K.askRedo], [], true)) === 1) { this.busy = false; this.redo(); }
    this.busy = false;
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    this.hold = Math.max(0, this.hold - dt * 0.5);
    if (!this.calm) this.arrow.setAlpha(0.7 + 0.3 * Math.sin(time / 160));
    if (!this.busy && !this.sliding && (this.idle += dt) > PATIENCE) { this.idle = 0; if (!this.point()) this.murmur(K.stuck); }
  }
}
