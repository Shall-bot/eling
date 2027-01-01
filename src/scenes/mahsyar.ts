import Phaser from 'phaser';
import { playMusic, sfx } from '../core/audio';
import { onLang, t, type L } from '../core/i18n';
import type { Say } from '../content/club';
import { BEAM, CROWD, FLOW, FLOW2, GROUP, HOSTS, LIGHT, LIGHT2, M, NAMES, POOLS, SWEAT, type Book } from '../content/mahsyar';
import { cellOf, next, outs, STEP, type Dir, type Flow } from '../game/arus';
import { answer, facing, stones, trace, turn, type Light } from '../game/beam';
import type { Point } from '../game/path';
import { Rolling } from '../game/rolling';
import type { Spot } from '../game/minimap';
import { RUN, type Npc } from '../game/world';
import { solve, type Cell } from '../game/yard';
import { cover, realmIntro, type Kind } from '../ui/gt';
import { H, LOOKS, Padang, seed, W, walkFrame, type Body } from './padang';

/* ================= 1. Arus manusia ================= */
const NX = 160, NY = 200, GX = 304, GY = 250, HALF = 44, LANE = 30, MOUTH = 14;
const node = (k: string): Point => { const [c, r] = cellOf(k); return { x: NX + c * GX, y: NY + r * GY }; };
interface Edge { from: string; to: string; d: Dir; a: Point }
interface Walker1 { b: Body; look: readonly [number, number]; e: Edge; at: number; speed: number; off: number; side: number }
/** Jarak dari pinggir tanah lapang tempat orang masuk ke arus, dan jauhnya mereka berdiri di dalam kerumunan. */
const GAP = HALF + 14, DEEP = 58;
/** Asep berlari selama terbawa arus, dalam piksel per detik. */
const DASH = 215;

export class CrowdScene extends Padang {
  protected readonly stage = 1;
  private walkers: Walker1[] = [];
  private at: string;
  private readonly edges: Edge[];
  private readonly nodes: string[];
  protected override readonly settled: boolean;
  private muttered = 0;
  private introOnly = false;

  /** `flow` = susunan arusnya; level lanjutan (`again`) langsung dimainkan tanpa pembuka alam. */
  constructor(key: string, private readonly flow: Flow, private readonly again: boolean) {
    super(key, NX * 2 + (flow.cols - 1) * GX);
    this.at = flow.start; this.settled = again;
    this.edges = Object.keys(flow.out).flatMap((k) => outs(flow, k).map((d) => ({ from: k, to: next(k, d), d, a: node(k) })));
    this.nodes = [...new Set(this.edges.flatMap((e) => [e.from, e.to]))];
  }

  /** Lorong dan tanah lapang, dilebarkan `side` ke samping dan `low` ke bawah. */
  private open(x: number, y: number, side = 0, up = 0, low = 0): boolean {
    const box = (x0: number, y0: number, x1: number, y1: number) => x > x0 - side && x < x1 + side && y > y0 - up && y < y1 + low;
    return this.nodes.some((k) => { const n = node(k); return box(n.x - HALF, n.y - HALF, n.x + HALF, n.y + HALF); })
      || this.edges.some((e) => { const a = e.a, b = node(e.to); return box(Math.min(a.x, b.x) - LANE, Math.min(a.y, b.y) - LANE, Math.max(a.x, b.x) + LANE, Math.max(a.y, b.y) + LANE); });
  }

  protected lay(): void {
    this.fill((x, y) => !this.open(x, y, 24, 4, 32));
    // Jejak di pasir menunjukkan arah tiap arus.
    const tracks = this.add.graphics().setDepth(-14).lineStyle(4, 0xb98a56, 0.75);
    for (const e of this.edges) {
      const [ux, uy] = STEP[e.d], long = ux ? GX : GY;
      for (let k = HALF + 6; k < long - HALF; k += 34) { const x = e.a.x + ux * k, y = e.a.y + uy * k; tracks.beginPath().moveTo(x - ux * 8 + uy * 11, y - uy * 8 + ux * 11).lineTo(x, y).lineTo(x - ux * 8 - uy * 11, y - uy * 8 - ux * 11).strokePath(); }
    }
    let i = 0;
    for (const e of this.edges) for (let n = 0; n < 17; n++, i++) {
      const look = LOOKS[Math.floor(seed(i) * LOOKS.length)]!, b = this.person(e.a.x, e.a.y, look[0], 0);
      b.frame = -1; // langkahnya diatur sendiri
      this.walkers.push({ b, look, e, at: (n + seed(i + 0.4) * 0.7) / 17, speed: 56 + seed(i + 0.2) * 14, off: (seed(i + 0.6) - 0.5) * 34, side: n % 2 ? 1 : -1 });
    }
  }

  protected override reset(): void {
    super.reset();
    this.at = this.flow.start; this.muttered = 0;
    this.pos = { ...node(this.flow.start) };
    this.exit = this.goal(node(this.flow.goal).x, node(this.flow.goal).y);
  }

  protected blocked(x: number, y: number): boolean {
    for (const k of this.nodes) {
      const n = node(k), dx = x - n.x, dy = y - n.y;
      if (Math.abs(dx) < HALF - 8 && Math.abs(dy) < HALF - 8) return false;
      // Mulut arus yang keluar bisa diinjak; begitu terinjak, Asep terbawa.
      if (outs(this.flow, k).some((d) => { const [ux, uy] = STEP[d], go = dx * ux + dy * uy, off = Math.abs(dx * uy) + Math.abs(dy * ux); return go > 0 && go < HALF + MOUTH && off < LANE - 4; })) return false;
    }
    return true;
  }
  protected override drawn(x: number, y: number): boolean { return !this.open(x, y); }

  /** Hanya pembukanya, untuk pintasan ?pembuka. */
  async showIntro(): Promise<void> { this.introOnly = true; await this.play(); this.introOnly = false; }

  protected async story(): Promise<void> {
    if (this.again) return this.enter(CROWD.again, CROWD.mission);
    this.hud.layer.hidden = true;
    playMusic('mahsyar');
    this.stand();
    await this.step(realmIntro(3, true));
    if (this.introOnly) { await this.rest(500); return this.quit(); }
    await this.dawn(CROWD.open, false);
    await this.firstTime('arus', () => this.follow());
    this.hud.layer.hidden = false;
    this.hud.mission(CROWD.mission);
    this.busy = false;
  }

  /** Tanpa kata: kamera hanya menunjukkan tujuannya. Arus mana yang diambil dicari sendiri oleh pemain. */
  private async follow(): Promise<void> {
    await this.pointOut(node(this.flow.goal), 30, 1700);
    await this.sweep(this.pos, 1400); this.watch = null;
  }

  protected override walked(): void {
    if (this.busy) return;
    const n = node(this.at), dx = this.pos.x - n.x, dy = this.pos.y - n.y;
    const e = this.edges.find((q) => q.from === this.at && dx * STEP[q.d][0] + dy * STEP[q.d][1] > HALF);
    if (e) this.run(this.ride(e));
  }

  protected override bumped(dx: number, dy: number): void {
    const n = node(this.at), off = Math.abs((this.pos.x - n.x) * dy) + Math.abs((this.pos.y - n.y) * dx);
    if (off > LANE || this.time.now < this.muttered || !this.edges.some((e) => e.to === this.at && STEP[e.d][0] === -dx && STEP[e.d][1] === -dy)) return;
    this.muttered = this.time.now + 9000;
    this.hud.murmur(CROWD.against);
  }

  /** Terbawa arus sampai ke tanah lapang berikutnya; tidak bisa dilawan. */
  private async ride(e: Edge): Promise<void> {
    const [ux, uy] = STEP[e.d], to = node(e.to), stop = { x: to.x - ux * 10, y: to.y - uy * 10 };
    this.busy = this.lost = true; this.halt(); this.hud.murmur(null); this.arrow.setVisible(false);
    this.offerRedo(() => this.back());
    this.stride(ux, uy); this.asep.anims.timeScale = RUN;
    const slip = (seed(this.time.now) - 0.5) * 14, mid = { x: this.pos.x + ux * 60 + uy * slip, y: this.pos.y + uy * 60 + ux * slip };
    for (const p of [mid, stop]) await this.step(new Promise<void>((done) => this.tweens.add({ targets: this.pos, x: p.x, y: p.y, duration: (Math.hypot(p.x - this.pos.x, p.y - this.pos.y) / DASH) * 1000, onComplete: () => done() })));
    this.at = e.to; this.lost = false; this.stand();
    if (e.to === this.flow.goal) {
      this.exit = null; this.hud.redo(null); this.hud.hint(null); this.hud.mission(null);
      await this.rest(400);
      await this.step(this.say(this.again ? CROWD.done : CROWD.half));
      return this.quit('next');
    }
    this.busy = false;
    if (e.to === this.flow.start) { this.failed(); this.hud.murmur(CROWD.back); }
  }

  private back(): void {
    if (this.at === this.flow.start) return;
    this.halt(); this.at = this.flow.start; this.pos = { ...node(this.flow.start) }; this.cam = this.camTarget();
    this.hud.redo(null); this.arrow.setVisible(false); this.failed();
  }

  protected override help(): void {
    this.run((async () => { this.busy = true; this.halt(); this.stand(); await this.follow(); this.busy = false; })());
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    for (const w of this.walkers) {
      const [ux, uy] = STEP[w.e.d], long = (ux ? GX : GY) - GAP * 2, total = long + DEEP * 2, b = w.b;
      w.at = (w.at + ((this.calm ? w.speed * 0.6 : w.speed) * dt) / total) % 1;
      // Keluar dari kerumunan, ikut arus, lalu masuk lagi ke kerumunan di ujungnya.
      const p = w.at * total, along = Phaser.Math.Clamp(p - DEEP, 0, long), into = Math.max(0, DEEP - p, p - DEEP - long) / DEEP, off = w.off + (w.side * DEEP - w.off) * into;
      b.x = w.e.a.x + ux * (GAP + along) + Math.abs(uy) * off; b.y = w.e.a.y + uy * (GAP + along) + Math.abs(ux) * off + 4;
      if (!b.s.visible) continue;
      // Masuk ke arus dan keluar darinya berarti berjalan ke samping arusnya, jadi hadapnya ikut berubah.
      const turn = p < DEEP ? -w.side : p > DEEP + long ? w.side : 0, dx = turn ? Math.abs(uy) * turn : ux, dy = turn ? Math.abs(ux) * turn : uy;
      b.s.setPosition(Math.round(b.x), Math.round(b.y)).setDepth(b.y).setAlpha(Math.min(1, (1 - into) * 5));
      walkFrame(b, w.look, dx, dy, Math.floor(time / 125 + w.speed));
    }
  }
}

/** Tiap level punya adegannya sendiri. */
export class Crowd1 extends CrowdScene { constructor() { super('mahsyar1', FLOW, false); } }
export class Crowd2 extends CrowdScene { constructor() { super('mahsyar1b', FLOW2, true); } }

/* ================= 2. Genangan keringat ================= */
const CELL = 30, OX = 468;
interface Part { yard: Rolling; oy: number; rocks: Phaser.GameObjects.Image[]; from: Cell; pushes: number }
const TOP = 250, LOW = TOP + POOLS.upper.length * CELL, END = LOW + POOLS.lower.length * CELL, WIDE = POOLS.lower[0]!.length * CELL;

export class SweatScene extends Padang {
  protected readonly stage = 2;
  private parts!: [Part, Part];
  private sliding = false;
  private hold = 0;
  private told = 0;

  constructor() { super('mahsyar2'); }

  protected lay(): void {
    const part = (map: string[], oy: number): Part => ({ yard: new Rolling(map), oy, rocks: [], from: { c: 10, r: map.length - 1 }, pushes: 0 });
    this.parts = [part(POOLS.upper, TOP), part(POOLS.lower, LOW)];
    for (const p of this.parts) {
      const map = p.oy === TOP ? POOLS.upper : POOLS.lower, rows = map.filter((r) => r.includes('~')).length;
      this.add.image(0, p.oy + map.findIndex((r) => r.includes('~')) * CELL - 4, `sungai${rows}`).setOrigin(0).setDepth(-12);
      map.forEach((row, r) => [...row].forEach((ch, c) => { if (ch === '#') this.add.image(OX + c * CELL + 15, p.oy + r * CELL + 30, 'batu', seed(c * 9 + r) < 0.3 ? 4 : 3).setOrigin(0.5, 1).setDepth(p.oy + r * CELL + 28); }));
      p.rocks = p.yard.crates.map(() => this.add.image(0, 0, 'batu', 0).setOrigin(0.5, 1));
    }
    // Orang-orang berdiri di kiri kanan, sebagian di dalam genangannya.
    this.fill((x, y) => (x < OX - 22 || x > OX + WIDE + 22 || y > END + 46 || y < TOP - 78) && !(Math.abs(x - W / 2) < 96 && y < TOP));
  }

  /** Yang berdiri di genangan besar terendam lebih dalam. */
  protected override person(x: number, y: number, who: number, frame: number, sink = 0): Body {
    const deep = this.parts.some((p) => { const map = p.oy === TOP ? POOLS.upper : POOLS.lower, r = Math.floor((y - p.oy) / CELL); return map[r]?.includes('~'); });
    return super.person(x, y, who, frame, deep ? 15 : sink);
  }

  protected override reset(): void {
    super.reset();
    this.parts.forEach((p) => this.restack(p));
    this.told = 0;
    this.pos = this.spot(this.parts[1], this.parts[1].from);
    this.exit = this.goal(W / 2, TOP - 62);
  }

  private restack(p: Part): void {
    p.yard.reset(); p.pushes = 0; this.sliding = false; this.hold = 0;
    p.rocks.forEach((s, i) => { const at = p.yard.crates[i]!; this.tweens.killTweensOf(s); this.put(p, s, at.c, at.r); s.setFrame(0); });
    this.walker?.refresh(); this.arrow.setVisible(false); this.hud.redo(null);
  }
  private put(p: Part, s: Phaser.GameObjects.Image, c: number, r: number): void { s.setPosition(OX + c * CELL + 15, p.oy + r * CELL + 30).setDepth(p.oy + r * CELL + 28); }

  private partAt(y: number): Part { return this.parts[y < LOW ? 0 : 1]; }
  private spot(p: Part, at: Cell): Point { return { x: OX + at.c * CELL + 15, y: p.oy + at.r * CELL + 20 }; }
  private cellAt(p: Part, x: number, y: number): Cell { return { c: Math.floor((x - OX) / CELL), r: Math.floor((y - p.oy) / CELL) }; }
  private here(p: Part): Cell { const at = this.cellAt(p, this.pos.x, this.pos.y - 2); return { c: Phaser.Math.Clamp(at.c, 0, p.yard.cols - 1), r: Phaser.Math.Clamp(at.r, 0, p.yard.rows - 1) }; }

  protected override spots(): Spot[] {
    return this.parts.flatMap((p) => [...(p.oy === TOP ? POOLS.upper : POOLS.lower).flatMap((row, r) => [...row].flatMap((ch, c): Spot[] => ch === '#' ? [{ ...this.spot(p, { c, r }), kind: 'batu' }] : [])), ...p.yard.crates.flatMap((c): Spot[] => c ? [{ ...this.spot(p, c), kind: 'gerak' }] : [])]);
  }
  /** Di peta kecil benda tampak sebesar aslinya, tanpa jarak badan Asep. */
  protected override drawn(x: number, y: number): boolean { return this.blocked(x, y, 0); }
  protected blocked(x: number, y: number, fat = 7): boolean {
    if (x < OX + 6 || x > OX + WIDE - 6 || y > END - 2 || y < TOP - 72) return true;
    if (y < TOP - 8) return Math.abs(x - W / 2) > 120;
    for (const px of [x - fat, x + fat]) for (const py of [y - fat * 0.7, y]) { const p = this.partAt(py), { c, r } = this.cellAt(p, px, py); if (p.yard.inside(c, r) && !p.yard.free(c, r)) return true; }
    return false;
  }

  protected async story(): Promise<void> {
    this.hud.layer.hidden = false;
    await this.dawn([...SWEAT.open, ...SWEAT.depth[this.form]]);
    // Tanpa kata: batunya, genangan yang harus dipijak, lalu tujuan di atas.
    const low = this.parts[1], rock = low.yard.crates.flatMap((c) => c ? [this.spot(low, c)] : []).sort((a, b) => Math.abs(a.x - W / 2) - Math.abs(b.x - W / 2))[0]!, pool = POOLS.lower.findIndex((r) => r.includes('~'));
    await this.firstTime('genangan', () => this.explain([[rock, 30], [{ x: W / 2, y: LOW + pool * CELL + 18 }, 10], [{ x: W / 2, y: TOP - 62 }, 30]]));
    this.hud.mission(SWEAT.mission);
    this.busy = false;
  }

  protected override walked(): void {
    if (this.busy) return;
    if (this.pos.y < TOP - 34) this.run(this.done());
    else if (this.told < 2 && this.pos.y < LOW + 20) { this.told = 2; this.hud.redo(null); this.hud.murmur(SWEAT.second); }
  }

  private async done(): Promise<void> {
    this.busy = true; this.halt(); this.exit = null; this.hud.redo(null); this.hud.hint(null); this.hud.mission(null);
    await this.step(this.say(SWEAT.done));
    await this.quit('next');
  }

  /** Menabrak batu mendorongnya; menabrak sudut menggeser Asep pelan supaya masuk ke celahnya. */
  protected override bumped(dx: number, dy: number, dt: number): void {
    if (this.sliding) return;
    const tx = this.pos.x + dx * 10, ty = this.pos.y - 2.5 + dy * 6, p = this.partAt(ty), { c, r } = this.cellAt(p, tx, ty), i = p.yard.crateAt(c, r);
    if (i >= 0) { this.lean(dx, dy); if ((this.hold += dt * 1.5) > 0.2) this.shove(p, i, dx, dy); return; }
    if (p.yard.inside(c, r) && !p.yard.free(c, r)) return;
    const mid = this.spot(p, { c, r }), k = 70 * dt;
    const x = dy ? this.pos.x + Phaser.Math.Clamp(mid.x - this.pos.x, -k, k) : this.pos.x, y = dx ? this.pos.y + Phaser.Math.Clamp(mid.y - this.pos.y, -k, k) : this.pos.y;
    if (!this.blocked(x, y)) this.pos = { x, y };
  }

  /** Ketuk batu: Asep ke sisi terdekatnya lalu mendorongnya menjauh. */
  protected override tapThing(q: Point): boolean {
    const p = this.partAt(q.y), { c, r } = this.cellAt(p, q.x, q.y), i = p.yard.crateAt(c, r);
    if (i < 0 || this.sliding) return i >= 0;
    if (this.partAt(this.pos.y) !== p) return false;
    const mid = this.spot(p, { c, r }), dx = mid.x - this.pos.x, dy = mid.y - this.pos.y, reach = p.yard.reach(this.here(p));
    const ways = ([[Math.sign(dx), 0, Math.abs(dx)], [0, Math.sign(dy), Math.abs(dy)]] as const).filter((w) => w[2] > 12).sort((a, b) => b[2] - a[2]);
    for (const [dc, dr] of ways) {
      const stand = { c: c - dc, r: r - dr }, before = p.yard.snapshot(), can = p.yard.push(i, dc, dr);
      p.yard.restore(before);
      if (!can || !p.yard.inside(stand.c, stand.r) || !reach.has(stand.r * p.yard.cols + stand.c)) continue;
      this.goThen(this.spot(p, stand), () => { const h = this.here(p); if (h.c === stand.c && h.r === stand.r) { this.shove(p, i, dc, dr); } });
      return true;
    }
    return false;
  }

  protected override pushes(): boolean { return this.sliding; }

  private shove(p: Part, i: number, dc: number, dr: number): void {
    const was = p.yard.crates[i]!, how = p.yard.push(i, dc, dr), rock = p.rocks[i]!, to = p.yard.last;
    this.hold = 0;
    if (!how) return;
    const n = Math.abs(to.c - was.c) + Math.abs(to.r - was.r);
    this.sliding = true; this.arrow.setVisible(false); this.walker.refresh(); sfx('geser'); this.lean(dc, dr, 260);
    if (!p.pushes++ && !this.told) { this.told = 1; if (n > 2) this.hud.murmur(SWEAT.roll); }
    this.offerRedo(() => this.redo());
    this.tweens.add({
      targets: rock, x: OX + to.c * CELL + 15, y: p.oy + to.r * CELL + 30, duration: 150 + 85 * n, ease: 'Sine.out',
      onUpdate: (tw) => { rock.setDepth(rock.y - 2).setFrame(this.calm ? 0 : Math.floor(tw.progress * n * 1.6) % 2); },
      onComplete: () => { rock.setFrame(0); if (how === 'sink') { sfx('cebur'); rock.setFrame(2).setDepth(-7); } this.sliding = false; },
    });
  }

  /** Tanda tujuannya ada di tengah atas. */
  protected override sunShift(): number { return 110; }

  /** Ulangi genangan yang sedang dihadapi saja; yang sudah dilewati tetap. */
  private redo(): void {
    if (this.sliding) return;
    const p = this.partAt(this.pos.y);
    this.halt(); this.pos = this.spot(p, p.from); this.restack(p); this.failed();
  }

  protected override help(): void {
    if (this.sliding) return;
    const p = this.partAt(this.pos.y), to = { c: 10, r: 0 }, first = solve(p.yard, this.here(p), (y) => y.open(p.from, to), 5000)?.[0], at = first && p.yard.crates[first.i];
    if (!p.yard.open(p.from, to) && (!first || !at)) return this.hud.murmur(SWEAT.stuck);
    if (first && at) this.point({ x: OX + at.c * CELL + 15 + first.dc * 4, y: p.oy + at.r * CELL + 14 + first.dr * 4 }, first.dc, first.dr);
  }

  protected override frame(time: number, dt: number): void { super.frame(time, dt); this.hold = Math.max(0, this.hold - dt * 0.5); }
}

/* ================= 3. Sinar matahari ================= */
/** Lapangannya satu setengah kali layar: susunan batunya di tengah, dan ada ruang kosong di keempat sisinya. */
const SIDE = 335, EDGE = 180, FIELD = 2048;
/** Jarak dari permukaan badan geode ke tengahnya, dan dari bukaannya ke tengahnya untuk tiap arah (atas, kanan, bawah, kiri). */
const ROCK = 19, MOUTH3 = [12, 10, 2, 10] as const;

export class BeamScene extends Padang {
  protected readonly stage = 3;
  private readonly cols: number;
  private readonly rows: number;
  private readonly bx: number;
  private readonly by: number;
  /** Barisan orang yang menutup jalan ke timur, dan jalan yang terbuka di antaranya. */
  private readonly wall: number;
  private readonly path: number;
  /** Banyaknya putaran tanpa hasil yang dihitung sekali gagal. */
  private readonly limit: number;
  protected override readonly settled: boolean;
  private map: readonly string[];
  private glass = new Map<string, Npc>();
  private lamps = new Map<string, Phaser.GameObjects.Image>();
  private end!: Phaser.GameObjects.Image;
  protected override readonly quake = false;
  /** Pendar (dijumlahkan ke gambar di bawahnya) dan garis sinarnya. */
  private glow!: Phaser.GameObjects.Graphics;
  private ray!: Phaser.GameObjects.Graphics;
  private dusk!: Phaser.GameObjects.Rectangle;
  /** Jalur sinar sekarang, jarak tiap belokannya dari awal, dan sejauh mana sinarnya sudah menjalar. */
  private track: Point[] = [];
  private cells: string[] = [];
  private far1: number[] = [];
  private shown = 0;
  /** Ruas sinar yang terlihat, [dari, sampai] dari awal jalurnya. Di dalam badan geode sinarnya tidak terlihat. */
  private spans: [number, number][] = [];
  private shone = new Set<string>();
  /** Banjir cahaya ke jalan yang terbuka, 0 sampai 1. */
  private flood = { v: 0 };
  private gate: { b: Body; y: number }[] = [];
  private lit = false;
  private won = false;
  private slide = 0;
  private turns = 0;

  /** `bw`, `bh` = ukuran petaknya; level lanjutan (`again`) langsung dimainkan tanpa penjelasan. */
  constructor(key: string, private readonly light: Light, private readonly bw: number, private readonly bh: number, private readonly again: boolean) {
    super(key, FIELD);
    this.map = light.map; this.settled = again; this.cols = light.map[0]!.length; this.rows = light.map.length;
    this.bx = Math.round((FIELD - this.cols * bw) / 2) + 26; this.by = Math.round((H - this.rows * bh) / 2);
    this.wall = this.bx + this.cols * bw + SIDE; this.path = this.mid(0, light.to).y + 10;
    this.limit = answer(light)!.length + 6;
  }
  private mid(c: number, r: number): Point { return { x: this.bx + c * this.bw + this.bw / 2, y: this.by + r * this.bh + this.bh / 2 }; }

  protected lay(): void {
    this.npcs = []; this.glass.clear(); this.lamps.clear(); this.gate = [];
    this.light.map.forEach((row, r) => [...row].forEach((ch, c) => {
      const p = this.mid(c, r), y = p.y + 22;
      if (ch === '#') this.add.image(p.x, y, 'batu', 3).setOrigin(0.5, 1).setDepth(y);
      else if (ch === 'o') this.lamps.set(`${c},${r}`, this.add.image(p.x, p.y + 30, 'pelita', 0).setOrigin(0.5, 1).setDepth(p.y + 26));
      else if (ch !== '.') {
        const n: Npc = { who: `bening${c},${r}`, x: p.x, y, reach: 36, side: 1, tall: 48, verb: M.turn, sprite: this.add.sprite(p.x, y, 'cermin', 0).setOrigin(0.5, 1).setDepth(y) };
        this.npcs.push(n); this.glass.set(`${c},${r}`, n);
      }
    }));
    const from = this.mid(-1, this.light.from), to = this.mid(this.cols, this.light.to);
    this.add.image(from.x - 8, from.y + 30, 'kristal').setOrigin(0.5, 1).setDepth(from.y + 26);
    this.end = this.add.image(to.x, to.y + 30, 'pelita', 0).setOrigin(0.5, 1).setDepth(to.y + 26);
    this.dusk = this.add.rectangle(0, 0, FIELD, H, 0xeac4b0).setOrigin(0).setDepth(-4).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.glow = this.add.graphics().setDepth(8999).setBlendMode(Phaser.BlendModes.ADD);
    this.ray = this.add.graphics().setDepth(9000);
    const inside = (x: number, y: number) => x > this.bx - SIDE && x < this.wall && y > this.by - EDGE && y < this.by + this.rows * this.bh + EDGE;
    this.fill((x, y) => !inside(x, y));
    // Yang berdiri di jalur timur akan menepi.
    this.gate = this.bodies.filter((b) => b.x >= this.wall - 4 && b.y > this.path - 34 && b.y < this.path + 62).map((b) => ({ b, y: b.y }));
  }

  protected override reset(): void {
    super.reset();
    this.map = this.light.map; this.turns = 0; this.lit = false;
    this.won = false; this.flood.v = 0; this.track = []; this.cells = []; this.shone.clear(); this.dusk.setAlpha(1);
    this.pos = { x: this.bx - 48, y: this.mid(0, this.light.from + 1).y + 20 };
    this.gate.forEach((g) => this.move(g, 0));
    this.shine(false);
    this.walker?.refresh();
  }

  private move(g: { b: Body; y: number }, k: number): void {
    const up = g.y < this.path + 14, y = g.y + (up ? -1 : 1) * k * 52, a = 1 - Math.max(0, k - 0.6) * 2.5;
    // Yang menepi benar-benar berjalan ke arah geraknya.
    const look = LOOKS.find((q) => q.includes(g.b.who as never)); if (look && k > 0) { g.b.frame = -1; walkFrame(g.b, look, 0, up ? -1 : 1, Math.floor(k * 14)); }
    g.b.y = y; g.b.s.setY(y + g.b.sink).setDepth(y).setAlpha(a); g.b.puddle?.setY(y).setDepth(y + 0.1).setAlpha(a);
  }

  protected blocked(x: number, y: number): boolean {
    if (x > this.wall - 18) return !this.lit || Math.abs(y - this.path) > 20 || x > FIELD - 20;
    if (x < this.bx - SIDE + 16 || y < this.by - EDGE + 22 || y > this.by + this.rows * this.bh + EDGE - 52) return true;
    const near = (p: Point, rx: number, dy: number) => Math.abs(x - p.x) < rx && y > p.y + 22 - dy && y < p.y + 27;
    if (near(this.mid(-1, this.light.from), 26, 14) || near(this.mid(this.cols, this.light.to), 26, 14)) return true;
    const c = Math.floor((x - this.bx) / this.bw), r = Math.floor((y - this.by) / this.bh);
    for (const rr of [r - 1, r, r + 1]) for (const cc of [c - 1, c, c + 1]) { const ch = this.light.map[rr]?.[cc]; if (ch && ch !== '.' && near(this.mid(cc, rr), ch === 'o' ? 26 : 22, 14)) return true; }
    return false;
  }

  protected override marks(): Point[] { return [this.exit ?? this.mid(this.cols, this.light.to)]; }
  protected override spots(): Spot[] {
    const lit = new Set(this.cells);
    return [{ ...this.mid(-1, this.light.from), kind: 'permata', on: true }, ...this.light.map.flatMap((row, r) => [...row].flatMap((ch, c): Spot[] => ch === '.' ? [] : [{ ...this.mid(c, r), kind: ch === '#' ? 'batu' : ch === 'o' ? 'permata' : 'gerak', on: ch === 'o' ? this.shone.has(`${c},${r}`) : lit.has(`${c},${r}`) }]))];
  }

  protected async story(): Promise<void> {
    if (this.again) return this.enter(BEAM.again, BEAM.mission);
    this.hud.layer.hidden = false;
    await this.dawn(BEAM.open);
    await this.firstTime('cermin', () => this.tour());
    this.hud.mission(BEAM.mission);
    this.busy = false;
  }

  /** Kamera menjelaskan tujuannya: kristal, lalu pelita satu per satu, lalu jalan yang masih tertutup, dan kembali. */
  private async tour(): Promise<void> {
    const home = this.home(), start = this.mid(-1, this.light.from), end = this.mid(this.cols, this.light.to);
    this.watch = { ...home };
    await this.sweep({ x: start.x + 60, y: start.y + 20 }, 900); this.cue(start);
    await this.step(this.say(BEAM.start));
    for (const k of [...this.lamps.keys()].sort((a, b) => cellOf(a)[0] - cellOf(b)[0] || cellOf(b)[1] - cellOf(a)[1])) { const p = this.mid(...(cellOf(k) as [number, number])); await this.sweep({ x: p.x + 40, y: p.y + 20 }, 650); this.cue(p); await this.rest(330); }
    await this.sweep({ x: end.x + 70, y: end.y }, 800); this.cue(end);
    await this.step(this.say(BEAM.goal));
    await this.sweep(home, 900);
    this.watch = null;
  }

  protected override async meet(n: Npc): Promise<void> {
    if (this.lit) return;
    const [c, r] = n.who.slice(6).split(',').map(Number) as [number, number];
    this.map = turn(this.map, c, r); this.arrow.setVisible(false);
    sfx('bening'); this.shine(true);
    this.offerRedo(() => { this.halt(); this.map = this.light.map; this.turns = 0; this.arrow.setVisible(false); this.hud.redo(null); this.shine(false); this.failed(); });
    if (trace(this.light, this.map).done) return this.done();
    // Berputar-putar tanpa hasil juga dihitung gagal, karena di sini tidak ada yang benar-benar mentok.
    if (++this.turns % this.limit === 0) this.failed();
  }

  /** Hitung jalur sinar yang baru; bagian yang tidak berubah tetap menyala, sisanya menjalar dari batu yang diputar. */
  private shine(ping: boolean): void {
    const { path, blocked } = trace(this.light, this.map), old = this.cells, pts = path.map(([c, r]) => this.mid(c, r)), last = path.at(-1)!, tail = pts.at(-1)!, prev = pts.at(-2)!;
    if (last[1] < 0 || last[1] >= this.rows) tail.y = prev.y + (tail.y - prev.y) * 0.9;
    if (blocked) { tail.x -= Math.sign(tail.x - prev.x) * 19; tail.y -= Math.sign(tail.y - prev.y) * 17; }
    this.cells = path.map(([c, r]) => `${c},${r}`); this.track = pts;
 this.far1 = [0];
    for (let i = 1; i < pts.length; i++) this.far1.push(this.far1[i - 1]! + Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y));
    // Sinar masuk sampai permukaan batunya, lalu keluar dari bukaannya.
    let from = 0; this.spans = [];
    path.forEach(([c, r], i) => {
      const face = 'abcd'.indexOf(this.map[r]?.[c] || '-'), p = path[i - 1]; if (face < 0 || !p) return;
      const [x, y] = facing('abcd'[face]!), front = x === p[0] - c && y === p[1] - r;
      this.spans.push([from, this.far1[i]! - (front ? MOUTH3[face]! : ROCK)]); from = this.far1[i]! + MOUTH3[face]!;
    });
    this.spans.push([from, this.far1.at(-1)!]);
    let same = 0; while (same + 1 < pts.length && this.cells[same + 1] === old[same + 1]) same++;
    this.shown = ping && !this.calm ? Math.min(this.shown, this.far1[same]!) : this.far1.at(-1)!;
    this.touch(false);
  }

  /** Nyalakan batu bening dan pelita yang sudah dicapai sinarnya. */
  private touch(ping: boolean): void {
    const hit = new Set(this.cells.filter((_, i) => this.far1[i]! <= this.shown + 0.5)), end = `${this.cols},${this.light.to}`;
    for (const [k, n] of this.glass) { const [c, r] = cellOf(k), face = 'abcd'.indexOf(this.map[r]![c]!), p = this.mid(c, r); n.sprite.setFrame((hit.has(k) ? 4 : 0) + face).setPosition(p.x, p.y + 24); }
    const on = new Set([...this.lamps.keys()].filter((k) => hit.has(k)));
    for (const [k, s] of this.lamps) s.setFrame(on.has(k) ? 1 : 0);
    // Pelita di seberang baru menyala kalau semua pelita lain juga menyala.
    if (hit.has(end) && on.size === this.lamps.size) on.add(end);
    this.end.setFrame(on.has(end) ? 1 : 0);
    if (ping && [...on].some((k) => !this.shone.has(k))) sfx('rapi');
    this.shone = on;
  }

  /** Titik pada jalur sinar, sejauh d dari awalnya. */
  private along(d: number): Point {
    let i = 1; while (i < this.track.length - 1 && this.far1[i]! < d) i++;
    const a = this.track[i - 1]!, b = this.track[i]!, k = Phaser.Math.Clamp((d - this.far1[i - 1]!) / (this.far1[i]! - this.far1[i - 1]!), 0, 1);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  }

  private paint(time: number): void {
    const g = this.glow.clear(), ray = this.ray.clear(); if (this.track.length < 2) return;
    const slow = this.calm ? 0 : Math.sin(time / 1100), head = this.along(this.shown);
    const seen = this.spans.filter(([a, b]) => a < b && a < this.shown).map(([a, b]) => [this.along(a), this.along(Math.min(b, this.shown))] as const);
    const line = (to: Phaser.GameObjects.Graphics, w: number, color: number, a: number) => { to.lineStyle(w, color, a); for (const [p, q] of seen) to.lineBetween(p.x, p.y, q.x, q.y); };
    const inside = (d: number) => !this.spans.some(([a, b]) => d >= a && d <= b);
    const halo = (p: Point, r: number, color: number, a: number) => { for (let i = 5; i > 0; i--) g.fillStyle(color, a).fillCircle(p.x, p.y, (r * i) / 5); };
    const flare = (p: Point, r: number) => { halo(p, r * 2 + slow, 0xffb040, 0.1); ray.fillStyle(0xffe27a, 0.9).fillCircle(p.x, p.y, r * 0.75).fillStyle(0xffffff, 1).fillCircle(p.x, p.y, r * 0.45); };
    // Sinar jatuh dari tepi matahari ke kristal: rapat dan terang di mataharinya, melebar dan melembut di tanah, dengan kilau yang turun.
    const at = this.track[0]!, drop = { x: at.x - 8, y: at.y - 2 };
    if (!this.won) {
      const x = this.sun.x - 66, y = this.sun.y + 22, dx = drop.x - x, dy = drop.y - y, d = Math.hypot(dx, dy), nx = -dy / d, ny = dx / d;
      const strip = (from: number, to: number, w: number, color: number, a: number) => { const q = (k: number, side: number) => { const r = (3 + 15 * k) * w * side; return { x: x + dx * k + nx * r, y: y + dy * k + ny * r }; }; g.fillStyle(color, a).fillPoints([q(from, -1), q(from, 1), q(to, 1), q(to, -1)] as Phaser.Math.Vector2[], true); };
      for (let i = 0; i < 8; i++) for (const [w, color, a] of [[1, 0xffa83c, 0.12], [0.55, 0xffc860, 0.16]] as const) strip(i / 8, (i + 1) / 8, w, color, a * (1.25 - i * 0.09));
      if (!this.calm) for (let i = 0; i < 3; i++) { const k = ((time / 2300 + i / 3) % 1) * 0.9; for (let j = 0; j < 6; j++) strip(k + j * 0.018, k + (j + 1) * 0.018, 0.32, 0xfff0c0, 0.3 * Math.sin((k / 0.9) * Math.PI) * Math.sin(((j + 0.5) / 6) * Math.PI)); }
      for (const [r, a] of [[1, 0.1], [0.65, 0.12]] as const) g.fillStyle(0xffb850, a).fillEllipse(drop.x, drop.y + 20, 74 * r, 24 * r);
    }
    halo(drop, 22 + slow, 0xff9a2c, 0.06);
    // Pendar lebar di tanah dan benda di sekitarnya, lalu intinya.
    for (const [w, a] of [[13, 0.12], [9, 0.16]] as const) line(g, w + slow, 0xffa030, a);
    line(ray, 5.5, 0xf0921c, 0.7); line(ray, 4, 0xffdc50, 1); line(ray, 2, 0xfffdf0, 1);
    // Kilau yang mengalir searah sinarnya.
    if (!this.calm) for (let d = (time * 0.07) % 96; d < this.shown; d += 96) { if (inside(d)) continue; const p = this.along(d), q = this.along(Math.max(0, d - 9)); ray.lineStyle(3, 0xffffff, 0.8).lineBetween(q.x, q.y, p.x, p.y); }
    // Kilau di bukaan tiap geode yang dilewati, dan di ujung sinarnya.
    this.spans.forEach(([a], i) => { if (i && a <= this.shown) flare(this.along(a), 6); });
    if (!inside(this.shown)) flare(head, 6);
    for (const k of this.shone) {
      const [c, r] = cellOf(k), p = this.mid(c, r), o = { x: p.x, y: p.y - 2 };
      halo(o, 31 + slow * 1.5, 0xffae38, 0.075);
    }
    // Cahayanya membanjiri jalan ke seberang.
    const f = this.flood.v; if (f > 0) { const e = this.mid(this.cols, this.light.to), x1 = e.x + (FIELD - e.x) * f; for (const [h0, h1, a] of [[5, 40, 0.06], [3, 24, 0.08]] as const) g.fillStyle(0xffb040, a).fillPoints([{ x: e.x, y: e.y - h0 }, { x: x1, y: this.path - 8 - (h1 * f) }, { x: x1, y: this.path - 8 + (h1 * f) }, { x: e.x, y: e.y + h0 }] as Phaser.Math.Vector2[], true); }
  }

  private get after(): Say[] { return this.again ? BEAM.last : BEAM.done; }

  private async done(): Promise<void> {
    this.busy = true; this.halt(); this.stand(); this.hud.redo(null); this.hud.hint(null); this.hud.mission(null);
    // Tunggu sinarnya sampai, lalu kamera bergeser halus ke jalan yang akan terbuka.
    while (this.shown < this.far1.at(-1)!) await this.rest(60);
    await this.rest(250);
    this.won = true;
    sfx('nyala');
    this.watch = { x: this.cam.x, y: this.cam.y + 24 };
    this.tweens.add({ targets: this.watch, x: this.wall - 40, y: this.path, duration: this.calm ? 1 : 1300, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.flood, v: 1, delay: this.calm ? 0 : 500, duration: this.calm ? 1 : 1300, ease: 'Sine.out' });
    this.tweens.add({ targets: this.dusk, alpha: 0.5, duration: 2200 });
    await this.rest(1500);
    const k = { v: 0 };
    this.tweens.add({ targets: k, v: 1, duration: this.calm ? 1 : 1700, ease: 'Sine.inOut', onUpdate: () => this.gate.forEach((g) => this.move(g, k.v)), onComplete: () => this.gate.forEach((g) => this.move(g, 1)) });
    await this.step(this.say(this.after.slice(0, 1)));
    this.lit = true; this.walker.refresh();
    this.watch = null;
    this.exit = this.goal(this.wall + 130, this.path);
    this.hud.mission(BEAM.way);
    this.npcs.forEach((n) => { n.reach = 0; });
    this.busy = false;
  }

  protected override walked(): void {
    if (this.busy || !this.lit || this.pos.x < this.wall + 70) return;
    this.busy = true; this.halt(); this.exit = null; this.hud.mission(null);
    this.run((async () => { await this.step(this.say(this.after.slice(1))); await this.quit('next'); })());
  }

  protected override help(): void {
    const s = answer(this.light, this.map)?.[0] ?? stones(this.map)[0];
    if (s) { const p = this.mid(...s); this.point({ x: p.x, y: p.y - 34 }, 0, 1); }
  }

  /** Selama teka-teki, matahari diam di atas kiri supaya sinarnya jatuh ke kristal tanpa melewati geode; setelahnya kembali ke tengah layar. */
  protected override sunShift(): number { this.slide += this.won ? -this.slide * 0.04 : this.bx + 128 - this.cam.x - this.slide; return this.slide; }

  /** Kamera ikut Asep, tapi tertarik ke tengah susunan supaya jalur sinarnya tetap terlihat. */
  private home(): Point { const x = this.bx + (this.cols * this.bw) / 2, y = this.by + (this.rows * this.bh) / 2; return { x: x + (this.pos.x - x) * 0.6, y: y + (this.pos.y - y) * 0.6 }; }
  /** Matahari tertinggal di atas saat kamera turun, jadi tidak pernah menutupi baris geode teratas. */
  protected override sunTop(top: number): number { return this.won ? top : Math.min(top, this.by - 80); }
  /** Selama cahayanya belum sampai, kameranya menjaga susunannya tetap terlihat. */
  protected override camTarget(): Point {
    if (!this.won && !this.watch && !this.focus) { this.watch = this.home(); const at = super.camTarget(); this.watch = null; return at; }
    return super.camTarget();
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    const all = this.far1.at(-1) ?? 0;
    if (this.shown < all) { this.shown = Math.min(all, this.shown + dt * 620); this.touch(true); }
    this.paint(time);
    // Tombol putar di layar sentuh hanya muncul di dekat geode, supaya tidak menutupi permata terakhir.
    this.hud.layer.classList.toggle('sepi', !this.near);
  }
}

export class Beam1 extends BeamScene { constructor() { super('mahsyar3', LIGHT, 70, 76, false); } }
export class Beam2 extends BeamScene { constructor() { super('mahsyar3b', LIGHT2, 56, 72, true); } }

/* ================= 4. Golongan ================= */
const PLACE: Record<Book, Point & { color: number; sheet: string; host: string }> = {
  taurat: { x: 310, y: 770, color: 0xde8e18, sheet: 'kitab-emas', host: 'bangkit4' },
  injil: { x: 1226, y: 790, color: 0x2c8cd6, sheet: 'kitab-biru', host: 'bangkit9' },
  zabur: { x: 330, y: 290, color: 0x8a54d6, sheet: 'kitab-ungu', host: 'bangkit6' },
  quran: { x: 1190, y: 280, color: 0x2eb05c, sheet: 'kitab-hijau', host: 'bangkit2' },
};
const BOOKS = Object.keys(PLACE) as Book[], RX = 196, RY = 116;
/** Tempat kosong di barisan depan rombongan Al-Qur'an, dan Ibu di sampingnya. */
const MY = { x: PLACE.quran.x + 40, y: PLACE.quran.y + RY - 16 }, MUM = { x: MY.x + 34, y: MY.y + 2 };

export class GroupScene extends Padang {
  protected readonly stage = 3;
  protected override readonly carry = false;
  protected override readonly settled = true;
  private books: { img: Phaser.GameObjects.Image; label: Phaser.GameObjects.Text; name: L; y: number }[] = [];
  private asked = new Set<string>();
  private hands: Phaser.GameObjects.Arc[] = [];

  constructor() { super('mahsyar4'); }

  protected lay(): void {
    this.npcs = []; this.books = [];
    const ellipse = (b: Book, x: number, y: number, grow = 0) => ((x - PLACE[b].x) / (RX + grow)) ** 2 + ((y - PLACE[b].y) / (RY + grow)) ** 2;
    for (const b of BOOKS) {
      const p = PLACE[b];
      for (const [k, a] of [[1.16, 0.1], [1.04, 0.13], [0.86, 0.14]] as const) this.add.ellipse(p.x, p.y - 6, RX * 2 * k, RY * 2 * k, p.color, a).setDepth(-15);
      const img = this.add.image(p.x, 0, p.sheet).setDepth(9000);
      const label = this.add.text(p.x, 0, '', { fontFamily: '"Alegreya Sans"', fontSize: '64px', fontStyle: 'bold', color: '#fff8e4', stroke: '#2a1c10', strokeThickness: 14 }).setOrigin(0.5, 0).setScale(0.29).setDepth(9001);
      this.books.push({ img, label, name: NAMES[b], y: p.y - 46 });
      const at = { x: p.x + (b === 'quran' ? -20 : 0), y: p.y + RY + 26 }, sprite = this.add.sprite(at.x, at.y, p.host, 0).setOrigin(0.5, 1).setDepth(at.y);
      sprite.setData('shadow', this.add.ellipse(at.x, at.y - 1, 26, 7, 0x5a3a30, 0.4).setDepth(-5));
      this.npcs.push({ who: b, ...at, reach: 40, sprite });
    }
    const mum = this.add.sprite(MUM.x, MUM.y, 'ibu-putih', 0).setOrigin(0.5, 1).setDepth(MUM.y);
    this.npcs.push({ who: 'ibu', ...MUM, reach: 0, sprite: mum });
    this.wear('quran', 'senang');
    const names = () => this.books.forEach((q) => q.label.setText(t(q.name)));
    names(); onLang(names);
    // Tiap rombongan mengelilingi kitabnya; siapa saja ada di semua golongan. Sisanya masih berdatangan dari tepi padang.
    this.fill((x, y) => {
      const home = BOOKS.find((b) => ellipse(b, x, y - 2) < 1);
      if (home) return !(home === 'quran' && ((Math.abs(x - MY.x) < 24 && Math.abs(y - MY.y) < 20) || (Math.abs(x - MUM.x) < 20 && Math.abs(y - MUM.y) < 14)));
      return (y > H - 10 && Math.abs(x - W / 2) > 200) || (y < 44 && Math.abs(x - W / 2) > 190) || ((x < 34 || x > W - 34) && Math.abs(y - 545) > 60);
    });
  }

  protected override wetness(k: number): number { return Math.round(super.wetness(k) * 0.8); }

  protected override reset(): void {
    super.reset();
    this.wear('ibu', 'cemas'); this.asked.clear(); this.hands.forEach((g) => g.destroy()); this.hands = [];
    this.pos = { x: W / 2, y: H - 70 };
  }

  protected blocked(x: number, y: number): boolean {
    if (x < 50 || x > W - 50 || y < 60 || y > H - 26) return true;
    return BOOKS.some((b) => ((x - PLACE[b].x) / (RX + 18)) ** 2 + ((y - PLACE[b].y - 4) / (RY + 12)) ** 2 < 1) || this.npcs.some((n) => n.reach > 0 && Math.hypot(x - n.x, (y - n.y) * 1.8) < 13);
  }
  /** Di peta, rombongannya tampak sebagai lingkaran; yang mana golongannya harus didatangi sendiri. */
  protected override drawn(x: number, y: number): boolean { return x < 40 || x > W - 40 || y < 50 || y > H - 16 || BOOKS.some((b) => ((x - PLACE[b].x) / RX) ** 2 + ((y - PLACE[b].y) / RY) ** 2 < 1); }
  protected override marks(): Point[] { return this.npcs.filter((n) => n.reach > 0 && !this.asked.has(n.who)); }

  protected async story(): Promise<void> {
    this.hud.layer.hidden = false;
    this.stand(); playMusic('mahsyar');
    await this.step(cover(false));
    await this.rest(500);
    await this.step(this.say(GROUP.open));
    this.hud.mission(GROUP.mission);
    this.busy = false;
  }

  protected override async meet(n: Npc): Promise<void> {
    await this.guide(n.x + (this.pos.x < n.x ? -34 : 34), n.y + 4);
    this.asked.add(n.who);
    if (n.who === 'quran') return this.found(n);
    const host = HOSTS[n.who as Exclude<Book, 'quran'>], asks: [L, Say[], Kind][] = [...host.asks];
    let last = host.open, joked = 0;
    // Tidak semua pertanyaan harus diajukan; hanya pamit yang mengakhiri percakapan.
    for (;;) {
      const pick = await this.step(this.ask(last, [...asks.map((a) => a[0]), host.leave], [...asks.map((a) => a[2]), 'pamit']));
      if (pick >= asks.length) break;
      const [[, says, kind]] = asks.splice(pick, 1) as [[L, Say[], Kind]];
      if (kind === 'tengil') joked = 1;
      await this.step(this.say(says.slice(0, -1)));
      last = says.at(-1)!;
    }
    await this.step(this.say([host.bye[joked]!]));
    this.busy = false;
  }

  private async found(n: Npc): Promise<void> {
    this.hud.mission(null);
    this.wear('ibu', 'senang');
    await this.step(this.say(GROUP.found));
    sfx(this.form === 'rapi' ? 'rapi' : 'bening');
    this.glow();
    await this.step(this.say(GROUP.hands[this.form], () => this.pose(10)));
    this.dim();
    // Masuk ke barisan, di tempat yang memang kosong untuknya.
    this.busy = true; this.focus = null;
    const steps = [{ x: MY.x, y: n.y + 6 }, MY];
    for (const p of steps) {
      const dx = p.x - this.pos.x, dy = p.y - this.pos.y; this.stride(dx, dy); this.asep.anims.timeScale = 0.8;
      await this.step(new Promise<void>((done) => this.tweens.add({ targets: this.pos, x: p.x, y: p.y, duration: Math.hypot(dx, dy) * 16, onComplete: () => done() })));
    }
    this.stand();
    await this.rest(500);
    this.focus = MUM;
    await this.step(this.say(GROUP.mum));
    this.focus = null;
    await this.step(this.say(GROUP.wait));
    this.hud.layer.hidden = true;
    this.tweens.add({ targets: this.far, v: 1, duration: this.calm ? 1 : 5200, ease: 'Sine.inOut' });
    await this.rest(1800);
    await this.step(this.say(GROUP.end, undefined, 2600));
    await this.rest(1400);
    await this.quit('next');
  }

  /** Menjauh dari kitab yang sedang didatangi. */
  protected override sunShift(): number { return Phaser.Math.Clamp((W / 2 - this.cam.x) * 0.25, -90, 90); }

  /** Cahaya di tangan Asep yang diangkat: jelas atau hampir tidak terlihat. */
  private glow(): void {
    const k = this.form === 'rapi' ? 1 : 0.45;
    for (const [r, color, a] of [[15, 0xffd84a, 0.28], [10, 0xffe88a, 0.5], [5, 0xfffff0, 0.95]] as const) {
      const g = this.add.circle(0, 0, r * (0.6 + 0.4 * k), color).setDepth(9300).setAlpha(0);
      this.hands.push(g);
      this.tweens.add({ targets: g, alpha: a * k, duration: 900 });
    }
  }
  private dim(): void { const old = this.hands; this.tweens.add({ targets: old, alpha: 0, duration: 500, onComplete: () => { old.forEach((g) => g.destroy()); this.hands = this.hands.filter((g) => !old.includes(g)); } }); }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    for (const g of this.hands) g.setPosition(Math.round(this.pos.x) + 12, Math.round(this.pos.y) - 30 + this.sink);
    this.books.forEach((q, i) => { const y = Math.round(q.y + (this.calm ? 0 : Math.sin(time / 700 + i) * 3)); q.img.setY(y); q.label.setY(y + 36); });
    this.npcs.forEach((n, i) => { n.sprite.setFrame(n.who === 'ibu' || this.calm ? 0 : Math.floor(time / 640 + i * 0.5) % 2); });
  }
}
