import type { Mark } from '../game/minimap';
import { plain } from '../game/faces';
import type Phaser from 'phaser';
import { musicAt, playMusic, sfx } from '../core/audio';
import { deedsForm, persist, save } from '../core/store';
import { BEFORE, CLAIMS, LIGHTS, MISSION, OPEN, PAGES, REACT, RECEIVE, SETTLE, SKIM, FIRE, UNEASY, leaves, opened, type Answer, type Claim, type Light, type Page } from '../content/hisab';
import { ball, loads, type Load } from '../content/mizan';
import { t } from '../core/i18n';
import type { Say, Who } from '../content/club';
import type { Point } from '../game/path';
import { AISLE, blowing, BURN, DOOR, fanAt, FUEL, HALLS_LIT, inside, LECTERN, rising, SHELF, solid, TALL, TOUCH, walled, WIDE, type Gust, type Torch } from '../game/flame';
import { Night } from '../game/night';
import { Leaf } from '../game/lembar';
import { World, type Npc } from '../game/world';
import { cover, gloom, realmIntro } from '../ui/gt';

type Box = readonly [number, number, number, number];

/** Detik mulai dan lamanya orang berbisik di dalam musik (sama dengan tools/suara_hisab.py), dan lama efek bisikannya. */
const MURMURS = [[40, 4.2]] as const, WHISPER = 3600;
interface Mote { s: Phaser.GameObjects.Sprite; it: Load; free: boolean }
type Glance = 'front' | 'right' | 'left' | 'back';

/** Bagian bersama ruang Hisab: gelap yang berkedip, bisikan, dan mulut yang terkunci. */
abstract class Ruang extends World {
  protected override readonly skin = 'asep-putih';
  protected override readonly carry = true;
  /** Sejauh kamera Mizan. */
  protected override readonly reach = 1.65;
  /** Berapa piksel gambarnya melebar ke luar ruangan. */
  protected readonly spill: Point = { x: 0, y: 0 };
  protected override readonly charted: string | null = '#4a6890';
  protected walls: Box[] = [];
  /** Bola amal yang mengitari Asep, sama dengan yang nanti dibawanya ke Mizan. */
  protected motes: Mote[] = [];
  private seal!: Phaser.GameObjects.Rectangle;
  /** Gelapnya ruangan sekarang dan yang dituju. */
  protected dark = 0.5;
  private darkNow = 0.5;
  protected flicker = 0;
  /** Asep yang menoleh; menggantikan gambar biasanya selama ada bisikan. */
  private turned!: Phaser.GameObjects.Sprite;
  private glance: Glance = 'front';
  private glanceAt = 0;
  private whispered = -WHISPER;

  protected build(): void {
    this.cameras.main.setBackgroundColor('#0b1424');
    this.add.image(-this.spill.x, -this.spill.y, this.scene.key).setOrigin(0).setDepth(-20);
    this.seal = this.add.rectangle(0, 0, 13, 4, 0xf4e2ae).setStrokeStyle(1, 0x6b4a24).setVisible(false);
    this.turned = this.add.sprite(0, 0, 'menoleh').setOrigin(0.5, 1).setVisible(false);
    this.lay();
  }
  protected abstract lay(): void;

  protected mote(it: Load, x: number, y: number, free: boolean): Mote { const m = { it, free, s: this.add.sprite(x, y, 'bola', ball(it)).setDepth(9050) }; this.motes.push(m); return m; }

  protected reset(): void {
    this.tweens.killAll();
    this.motes.forEach((m) => m.s.destroy()); this.motes = [];
    this.flicker = 0; this.dark = this.darkNow = 0.5;
    this.seal.setVisible(false); this.turned.setVisible(false); this.asep.setVisible(true);
    this.whispered = -WHISPER; this.glance = 'front';
    this.hud.murmur(null);
  }

  protected blocked(x: number, y: number): boolean {
    return x < 14 || x > this.W - 14 || y < 108 || y > this.H - 8 || this.walls.some(([a, b, c, d]) => x > a - 9 && x < c + 9 && y > b - 2 && y < d + 6);
  }

  /** Tempat bola ke-`i` di lingkarannya. Jaraknya merapat pelan saat jumlahnya berubah. */
  private orbit(i: number, time: number): Point {
    const all = this.motes.filter((m) => m.s.visible && !m.free || m === this.motes[i]), a = (all.indexOf(this.motes[i]!) / all.length) * Math.PI * 2 + (this.calm ? 0 : time / 2600);
    return { x: this.pos.x + Math.cos(a) * 46, y: this.pos.y - 20 + Math.sin(a) * 20 };
  }
  /** Bola keluar dari satu titik, melengkung, lalu ikut mengitari Asep. */
  protected join(m: Mote, duration = 950): void {
    const from = { x: m.s.x, y: m.s.y }, at = { t: 0 }, i = this.motes.indexOf(m);
    m.s.setDepth(9700).setScale(0.2);
    this.tweens.add({ targets: at, t: 1, duration: this.calm ? 1 : duration, ease: 'Sine.inOut', onComplete: () => { m.free = false; m.s.setScale(1); },
      onUpdate: () => { const p = this.orbit(i, this.time.now), t = at.t; m.s.setPosition(from.x + (p.x - from.x) * t, from.y + (p.y - from.y) * t - Math.sin(Math.PI * t) * 26).setScale(Math.min(1, 0.2 + t * 2)); } });
  }

  protected whisper(): void { sfx('bisik'); this.whispered = this.time.now; }

  /** Selama ada bisikan, Asep yang sedang diam menghadap depan menoleh ke kanan dan kiri, kadang ke belakang. */
  private listen(time: number): void {
    const at = musicAt('hisab'), heard = time - this.whispered < WHISPER || MURMURS.some(([a, d]) => at >= a && at < a + d);
    const idle = !this.asep.anims.isPlaying && plain(this.asep) === 0 && !this.seal.visible;
    if (!heard || !idle) this.glance = 'front';
    else if (time > this.glanceAt) {
      const last = this.glance, roll = Math.random();
      this.glance = last === 'front' ? (roll < 0.5 ? 'right' : 'left') : last === 'back' ? 'front' : roll < 0.3 ? 'back' : roll < 0.8 ? (last === 'right' ? 'left' : 'right') : 'front';
      this.glanceAt = time + (this.glance === 'front' ? 300 : this.glance === 'back' ? 750 : 550 + Math.random() * 350);
    }
    const on = this.glance !== 'front';
    this.asep.setVisible(!on); this.turned.setVisible(on);
    if (!on) return;
    if (this.glance === 'back') this.turned.setTexture(this.skin, 3); else this.turned.setTexture('menoleh', 0);
    this.turned.setFlipX(this.glance === 'left').setPosition(this.asep.x, this.asep.y).setDepth(this.asep.depth).setTint(this.asep.tintTopLeft);
  }

  /** Mulut Asep terkunci, lalu anggota tubuhnya (atau narasi) yang bicara. */
  protected async gag(then: Say[], line = REACT.gag, sealed?: () => void): Promise<void> {
    await this.step(this.say([line]));
    sfx('bisu'); this.seal.setVisible(true); this.feel('takut'); this.pose(0);
    if (!this.calm) this.cameras.main.shake(160, 0.004);
    await this.step(this.say([REACT.sealed]));
    sealed?.();
    if (then.length) await this.step(this.say(then));
    this.seal.setVisible(false); this.feel(''); this.pose(0);
  }

  protected override frame(time: number, dt: number): void {
    this.hud.murmurAt(this.headOf('asep'));
    this.listen(time);
    this.motes.forEach((m, i) => { if (!m.free) { const p = this.orbit(i, time); m.s.setPosition(Math.round(p.x), Math.round(p.y)).setDepth(this.pos.y + (p.y > this.pos.y - 20 ? 1 : -1)); } });
    this.seal.setPosition(Math.round(this.pos.x), Math.round(this.pos.y) - 24).setDepth(this.pos.y + 1);
    this.flicker = Math.max(0, this.flicker - dt / 1.6);
    this.darkNow += (this.dark - this.darkNow) * (1 - Math.exp(-dt * 4));
    const blink = this.calm || !this.flicker ? 0 : (Math.sin(time / 37) * Math.sin(time / 91) > 0 ? 0.42 : 0) * this.flicker;
    gloom.style.opacity = Math.min(1, this.darkNow + blink + (this.calm ? 0 : Math.sin(time / 700) * 0.03)).toFixed(2);
    const p = this.toScreen(this.pos.x, this.pos.y - 18);
    gloom.style.setProperty('--gx', `${Math.round(p.x)}px`); gloom.style.setProperty('--gy', `${Math.round(p.y)}px`);
  }
}

/** Kitab dari dekat: letaknya di ruangan, tepat di atas Asep yang berdiri di depan altar. */
const BOOK = { x: WIDE / 2 - 210, y: LECTERN - 214, w: 420, h: 174 }, SPINE = BOOK.x + BOOK.w / 2, STAND = { x: SPINE, y: LECTERN + 28 };
/** Altar kitab: setengah lebarnya dan seberapa jauh ke belakang. */
const ALTAR = { half: 104, deep: 66 };
/** Seberapa dekat kameranya saat kitab dibuka, supaya tulisannya terbaca. */
const CLOSE = 1.65;
/** Satu lubang angin: dua petak rak yang berisi kipas dan gulungan angin yang turun darinya. */
interface Vent { g: Gust; fans: Phaser.GameObjects.Sprite[]; puffs: Phaser.GameObjects.Image[] }
/** Gambar kejadian di lembar kanan. */
const PICTURE = { x: SPINE + 9, y: BOOK.y + 24, w: 180, h: 126 };
const INK = 8;
/** Halaman kiri dan kanan di dalam kitab-besar.png, dan kerapatan salinan halaman kiri yang ikut terbawa saat dibalik. */
const PAGE = { w: 199, h: 154, left: 11, right: 210, top: 9 }, RES = 3, PLAIN = 0xffffff, DARK = 0xb9a7b4;
/** Berapa kali apinya mati sebelum petunjuk ditawarkan. */
const PATIENCE = 5;
/** Satu obor: apinya, cahayanya, dan sampai kapan menyala (0 = mati). */
interface Flare { t: Torch; fire: Phaser.GameObjects.Sprite; glow: Phaser.GameObjects.Image; size: number; until: number }
/** Satu kitab besar: lembarannya dibalik satu per satu, dan Asep menjawab tiap kejadian. */
export class Hisab1 extends Ruang {
  private book!: Phaser.GameObjects.Image;
  private pageL!: Phaser.GameObjects.Image;
  private pageR!: Phaser.GameObjects.Image;
  private copy!: Phaser.Textures.CanvasTexture;
  private leaves: Leaf[] = [];
  private witness!: Phaser.GameObjects.Image;
  private title!: Phaser.GameObjects.Text;
  private ink: Phaser.GameObjects.Rectangle[] = [];
  private face!: Phaser.GameObjects.Sprite;
  private disc!: Phaser.GameObjects.Arc;
  private card: { parts: (Phaser.GameObjects.Image | Phaser.GameObjects.Rectangle)[]; host: Phaser.GameObjects.Sprite; hostAt: Point; asepAt: Point } | null = null;
  protected override readonly bigSign = true;
  /** Teka-teki api: obor dan pintu tiap ruang, ruang yang sedang dimainkan, dan api di tangan Asep (detik yang tersisa). */
  private flares: Flare[][] = [];
  /** Dua daun tiap pintu, dan cahaya yang masuk lewat selanya. */
  private doors: { leaves: Phaser.GameObjects.Image[]; light: Phaser.GameObjects.Rectangle; spill: Phaser.GameObjects.Image }[] = [];
  private vents: Vent[][] = [];
  /** Obor di lorong menuju kitab, dan mana yang sudah menyala. */
  private lane: { at: Point; fire: Phaser.GameObjects.Sprite; glow: Phaser.GameObjects.Image; on: boolean }[] = [];
  private brand!: Npc;
  private held = false;
  /** Sampai kapan ajakan "Taruh" tampil; hanya sesudah pertama kali mengangkat (0 = belum pernah). */
  private shown = 0;
  private night!: Night;
  private closeUp = false;
  private open = [false, false];
  private hall = -1;
  private fuel = 0;
  private torch!: Phaser.GameObjects.Sprite;
  private torchGlow!: Phaser.GameObjects.Image;
  private lost = 0;
  private told = { out: false, blown: false, bare: false, fade: false };
  /** Petunjuk: ambil api dari sini, bawa ke sana. */
  private clue: [Point, Flare] | null = null;
  private clock = 0;
  constructor() { super('hisab1', WIDE, TALL); }

  protected lay(): void {
    if (!this.anims.exists('api')) this.anims.create({ key: 'api', frames: 'api', frameRate: 11, repeat: -1 });
    const flame = (x: number, y: number) => { const f = this.add.sprite(x, y, 'api').setOrigin(0.5, 1); return this.calm ? f : f.play({ key: 'api', startFrame: Math.floor(x) % 8 }); };
    const glow = (x: number, y: number, w = 150) => this.add.image(x, y, 'cahaya-api').setDisplaySize(w, w * 0.55).setBlendMode('ADD').setDepth(-9);
    const post = (t: Point, cracked = false) => { this.add.image(t.x, t.y + 5, 'tiang-hisab', cracked ? 1 : 0).setOrigin(0.5, 1).setDepth(t.y); return { glow: glow(t.x, t.y, 210), fire: flame(t.x, t.y - 48).setDepth(t.y + 1) }; };
    const shelves = (all: readonly Box[]) => all.forEach(([a, , c, d]) => { this.add.image(a, d, `rak${c - a}`).setOrigin(0, 1).setDepth(d); this.add.rectangle(a, d, c - a, 6, 0x070c18, 0.4).setOrigin(0).setDepth(-10); });
    const mid = (DOOR[0] + DOOR[1]) / 2;
    HALLS_LIT.forEach((h, i) => {
      this.add.image(0, h.door, 'sekat').setOrigin(0, 1).setDepth(h.door);
      this.doors.push({
        light: this.add.rectangle(mid, h.door, 2, SHELF - 16, 0xffedb8, 0.85).setOrigin(0.5, 1).setDepth(h.door - 2),
        spill: this.add.image(mid, h.door + 8, 'cahaya-api').setBlendMode('ADD').setDepth(-9),
        leaves: [0, 1].map((k) => this.add.image(mid, h.door, 'pintu', k).setOrigin(k ? 0 : 1, 1).setDepth(h.door - 1)),
      });
      shelves(h.shelves);
      this.vents[i] = h.gusts.map((g) => ({ g,
        fans: fanAt(g).map((x) => this.add.sprite(x, g.box[1] - 14, 'kipas', 0).setOrigin(0.5, 1).setDepth(g.box[1] + 0.5)),
        puffs: Array.from({ length: 6 }, () => this.add.image(0, 0, 'hembus').setDepth(8960).setVisible(false)) }));
      this.add.image(h.fire.x, h.fire.y + 3, 'tungku').setOrigin(0.5, 1).setDepth(h.fire.y); glow(h.fire.x, h.fire.y, 230);
      for (const k of [-9, 0, 9]) flame(h.fire.x + k, h.fire.y - 19 + (k ? 0 : 2)).setDepth(h.fire.y + 1).setScale(k ? 1.1 : 1.5);
      this.flares[i] = h.torches.map((t) => { const p = post(t, t.short); return { t, until: 0, size: p.glow.scaleX, ...p }; });
    });
    shelves(AISLE.shelves);
    this.lane = AISLE.torches.map((at) => ({ at, on: false, ...post(at) }));
    this.torchGlow = glow(0, 0, 150); this.torch = flame(0, 0);
    this.night = new Night(this);
    const { x } = STAND, y = LECTERN;
    this.add.ellipse(x, y - 1, ALTAR.half * 2 + 22, 22, 0x050a16, 0.5).setDepth(-6);
    this.walls.push([x - ALTAR.half, y - ALTAR.deep, x + ALTAR.half, y - 2]);
    this.npcs.push({ who: 'kitab', x, y, sprite: this.add.sprite(x, y, 'altar-kitab', 0).setOrigin(0.5, 1).setDepth(y), reach: 58, side: 0.4, tall: 122, verb: OPEN });
    this.brand = { who: 'obor', x: 0, y: 0, sprite: this.add.sprite(0, 0, 'obor-tangan', 0).setOrigin(0.5, 1), reach: 34, tall: 16, verb: FIRE.take };
    this.npcs.push(this.brand);
    this.book = this.add.image(BOOK.x, BOOK.y, 'kitab-besar').setOrigin(0).setDepth(9500);
    [this.pageL, this.pageR] = [PAGE.left, PAGE.right].map((x) => this.add.image(BOOK.x, BOOK.y, 'kitab-besar').setOrigin(0).setCrop(x, PAGE.top, PAGE.w, PAGE.h).setDepth(9500.5)) as [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
    this.copy = this.textures.exists('halaman') ? this.textures.get('halaman') as Phaser.Textures.CanvasTexture : this.textures.createCanvas('halaman', PAGE.w * RES, PAGE.h * RES)!;
    this.leaves = [0, 1, 2].map((i) => new Leaf(this, 'lembaran', 'halaman', RES, SPINE, BOOK.y + 9, 9560 + i * 5));
    this.disc = this.add.circle(SPINE - 100, BOOK.y + 46, 19, 0x3a2a24).setStrokeStyle(2, 0xb98a3e).setDepth(9501);
    this.face = this.add.sprite(SPINE - 100, BOOK.y + 60, 'kakek', 0).setOrigin(0.5, 31 / 50).setCrop(0, 0, 40, 31).setDepth(9502);
    this.title = this.add.text(SPINE - 100, BOOK.y + 80, '', { fontFamily: '"Alegreya Sans"', fontSize: '64px', fontStyle: 'bold', color: '#3b2416' }).setOrigin(0.5).setScale(0.23).setDepth(9501);
    this.ink = Array.from({ length: INK }, (_, i) => this.add.rectangle(SPINE - 24, BOOK.y + 98 + i * 7, 1, 2, 0).setOrigin(1, 0).setDepth(9501)); // ditulis dari kanan
    this.witness = this.add.image(0, 0, 'saksi', 0).setDepth(9600).setVisible(false);
  }

  private get spread(): (Phaser.GameObjects.Image | Phaser.GameObjects.Text | Phaser.GameObjects.Rectangle | Phaser.GameObjects.Arc | Phaser.GameObjects.Sprite)[] { return [this.book, this.pageL, this.pageR, this.disc, this.face, this.title, ...this.ink]; }

  protected override reset(): void {
    super.reset();
    this.closeCard();
    this.pos = { x: STAND.x, y: TALL - 36 }; this.closeUp = false;
    this.hall = -1; this.fuel = this.lost = 0; this.clue = null; this.told = { out: false, blown: false, bare: false, fade: false }; this.open = [false, false]; this.walker?.refresh();
    this.flares.flat().forEach((f) => { f.until = 0; }); this.lane.forEach((q) => { q.on = false; }); this.doors.forEach((_, i) => this.slide(i, 0));
    this.dark = 0; this.held = false; this.shown = 0; this.settle(HALLS_LIT[0]!.rest); this.night.set(0.52, true);
    this.hud.hint(null);
    this.spread.forEach((p) => p.setVisible(false)); this.leaves.forEach((q) => q.show(false)); this.witness.setVisible(false);
    const n = this.npcs[0]!; n.sprite.setFrame(0); n.reach = 0;
  }

  protected override goalNpc(): Npc | null { return this.open[1] ? this.npcs[0]! : null; }
  /** Peta kecil: "!" di obor tangan selama tergeletak. Tiang apinya sendiri sudah tergambar sebagai benda (`solid`). */
  protected override marks(): Mark[] { return this.held || this.open[this.hall] || !HALLS_LIT[this.hall] ? super.marks() : [{ x: this.brand.x, y: this.brand.y }]; }

  protected async story(): Promise<void> {
    this.hud.layer.hidden = true;
    playMusic('hisab');
    this.watch = { x: STAND.x, y: LECTERN - 30 }; this.cam = this.camTarget();
    await this.step(realmIntro(4, true));
    this.stand();
    await this.enter(0);
  }

  /** Kamera ke satu benda, lalu menunjuknya. */

  /** Masuk satu ruang berobor. Kamera turun melewati rak-rak ke pintunya, lalu ke satu tiang; di ruang berikutnya hanya angin dan mangkuk retaknya. */
  private async enter(hall: number): Promise<void> {
    this.busy = true; this.halt(); this.stand();
    const h = HALLS_LIT[hall]!;
    this.hall = hall; this.fuel = this.lost = 0; this.clue = null; this.hud.hint(null); this.hud.mission(null); this.dark = 0.1;
    this.held = false; this.settle(h.rest); this.brand.reach = 34;
    if (hall) {
      const [a, b, c, d] = h.gusts[0]!.box;
      await this.pointOut({ x: (a + c) / 2, y: (b + d) / 2 }, 40, 1100, 300);
      await this.pointOut(h.torches.find((t) => t.short)!, 80, 1100, 200);
      await this.step(this.say(FIRE.wind));
    } else {
      await this.pointOut({ x: STAND.x, y: h.door }, 70, 2200, 200);
      await this.step(this.say(FIRE.open));
      await this.pointOut(h.torches[0]!, 80, 800, 500);
    }
    await this.sweep(this.pos, 900);
    this.watch = null; this.hud.layer.hidden = false; this.hud.mission(FIRE.mission); this.busy = false;
  }

  /** Obor tangan tergeletak di satu tempat. */
  private settle(p: Point): void { Object.assign(this.brand, { x: p.x, y: p.y, tall: 16, verb: FIRE.take }); }
  /** Angkat obornya, atau taruh di samping Asep. */
  private grab(): void {
    this.held = !this.held; sfx('taruh');
    if (this.held) { this.brand.tall = 52; this.brand.verb = FIRE.drop; if (!this.shown) this.shown = this.clock + 3; this.walked(); return; }
    const x = [16, -16, 0].map((d) => this.pos.x + d).find((q) => !this.blocked(q, this.pos.y + 1)) ?? this.pos.x;
    this.settle({ x, y: this.pos.y + 3 });
  }

  private lit(f: Flare): boolean { return f.until > this.clock; }

  protected override walked(): void {
    if (this.busy) return;
    if (this.open[1]) for (const q of this.lane) if (!q.on && Math.abs(q.at.y - this.pos.y) < 120) { q.on = true; if (q.at.x < STAND.x) sfx('kobar'); }
    if (this.hall === 0 && this.open[0] && this.pos.y < HALLS_LIT[0]!.door - SHELF - 4) return this.run(this.enter(1));
    const h = HALLS_LIT[this.hall]; if (!h || this.open[this.hall]) return;
    const near = (p: Point, r = TOUCH) => Math.hypot(p.x - this.pos.x, p.y + 6 - this.pos.y) < r, all = this.flares[this.hall]!;
    if (!this.held) { if (near(h.fire, TOUCH + 8) && !this.told.bare) { this.told.bare = true; this.hud.murmur(FIRE.bare); } return; }
    if (near(h.fire, TOUCH + 8)) return this.kindle();
    const f = all.find((q) => near(q.t)); if (!f) return;
    if (this.lit(f)) { if (!f.t.short) return this.kindle(); if (this.fuel <= 0) return this.kindle(); }
    if (this.fuel <= 0) return;
    const fresh = !this.lit(f);
    f.until = f.t.short ? this.clock + BURN : Infinity;
    if (!fresh) return;
    this.kindle(true); this.clue = null; sfx('kobar');
    if (all.every((q) => this.lit(q))) this.run(this.unlock());
  }
  /** Api di tangan jadi penuh lagi. */
  private kindle(quiet = false): void { if (this.fuel <= 0 && !quiet) sfx('taruh'); this.fuel = FUEL; }

  private async unlock(): Promise<void> {
    this.busy = true; this.halt(); this.stand(); this.hud.hint(null); this.hud.mission(null);
    const i = this.hall, y = HALLS_LIT[i]!.door;
    this.flares[i]!.forEach((f) => { f.until = Infinity; }); if (this.held) this.grab(); this.fuel = 0; this.brand.reach = 0;
    await this.sweep({ x: STAND.x, y: y - 6 }, 1100);
    // Cahaya menyelinap di sela kedua daunnya, pintunya bergetar sebentar, lalu bergeser ke balik rak.
    const at = { v: 0 }, turn = (v: number, duration: number, ease: string) => this.step(new Promise<void>((done) => { this.tweens.add({ targets: at, v, duration: this.calm ? 1 : duration, ease, onUpdate: () => this.slide(i, at.v), onComplete: () => done() }); }));
    sfx('nyala'); await turn(0.05, 380, 'Sine.out');
    await this.rest(260);
    sfx('geser'); this.dust(y); await turn(1, 1500, 'Cubic.inOut');
    await this.rest(450);
    this.open[i] = true; this.walker.refresh();
    if (i) { this.npcs[0]!.reach = 58; await this.sweep({ x: STAND.x, y: LECTERN - 6 }, 2600); this.cue({ x: STAND.x, y: LECTERN }, 126); await this.rest(900); this.hud.mission(MISSION); }
    await this.sweep(this.pos, i ? 2200 : 900); this.watch = null;
    this.busy = false;
  }
  /** Seberapa terbuka pintunya, 0 sampai 1. */
  private slide(i: number, v: number): void {
    const { leaves, light, spill } = this.doors[i]!, mid = STAND.x, w = 40 * v;
    leaves[0]!.setX(mid - w); leaves[1]!.setX(mid + w);
    light.setVisible(v > 0).setSize(Math.max(1, w * 2), SHELF - 16).setX(mid - w).setOrigin(0, 1).setAlpha(0.85 * (1 - v));
    spill.setVisible(v > 0).setDisplaySize(60 + v * 160, 40 + v * 70).setAlpha(Math.min(1, v * 4));
  }
  private dust(y: number): void {
    if (this.calm) return;
    for (let k = 0; k < 12; k++) {
      const side = k % 2 ? 1 : -1, p = this.add.circle(STAND.x + side * (8 + ((k * 17) % 34)), y + 2, 3 + (k % 3), 0x9fb0c8, 0.5).setDepth(y + 2);
      this.tweens.add({ targets: p, x: p.x + side * 16, y: y - 6 - (k % 4) * 4, scale: 2, alpha: 0, delay: k * 90, duration: 900, onComplete: () => p.destroy() });
    }
  }

  /** Apinya mati di jalan, habis atau tertiup. */
  private snuff(blown: boolean): void {
    this.fuel = 0; const k = blown ? 'blown' : 'out';
    if (!this.told[k]) { this.told[k] = true; this.hud.murmur(FIRE[k]); }
    const puff = this.add.circle(this.torch.x, this.torch.y - 6, 4, 0xb8c0cc, 0.6).setDepth(this.torch.depth);
    this.tweens.add({ targets: puff, y: puff.y - 18, alpha: 0, scale: 2, duration: 600, onComplete: () => puff.destroy() });
    this.fail();
  }
  /** Setelah beberapa kali gagal, tombol petunjuknya muncul. */
  private fail(): void {
    if (++this.lost >= PATIENCE) this.hud.hint(() => { if (this.busy) return; this.clue = this.advise(); if (!this.held) this.cue(this.brand, 40); });
  }
  /** Obor berikutnya: yang awet dan terdekat dari api mana pun dulu, lalu mangkuk retaknya. */
  private advise(): [Point, Flare] | null {
    const h = HALLS_LIT[this.hall]!, all = this.flares[this.hall]!, foot = (p: Point) => ({ x: p.x, y: p.y + 14 });
    const far = (a: Point, b: Point) => { let d = 0, p = a; for (const q of this.walker.to(a, b)) { d += Math.hypot(q.x - p.x, q.y - p.y); p = q; } return d; };
    const from = [h.fire, ...all.filter((f) => this.lit(f) && !f.t.short).map((f) => f.t)], off = all.filter((f) => !this.lit(f));
    // Mangkuk retak terakhir, menurut urutan keliling yang paling singkat dari tempat Asep.
    const tour = (at: Point, left: Flare[]): [number, Flare[]] => left.map((f): [number, Flare[]] => { const [d, rest] = tour(foot(f.t), left.filter((q) => q !== f)); return [far(at, foot(f.t)) + d, [f, ...rest]]; }).sort((a, b) => a[0] - b[0])[0] ?? [0, []];
    const next = off.some((f) => !f.t.short) ? off.filter((f) => !f.t.short) : tour(this.pos, off)[1].slice(0, 1);
    const best = next.flatMap((f) => from.map((p) => ({ f, p, d: far(foot(p), foot(f.t)) }))).sort((a, b) => a.d - b.d)[0];
    return best ? [best.p, best.f] : null;
  }

  /** Mengetuk altar = pergi membuka kitabnya; mengetuk tiang api atau tungku = berjalan ke kakinya. */
  protected override tapThing(p: Point): boolean {
    const altar = this.npcs[0]!;
    if (altar.reach && Math.abs(p.x - altar.x) < ALTAR.half && p.y < altar.y + 4 && p.y > altar.y - 120) { this.goThen(STAND, () => this.run(this.meet(altar))); return true; }
    const h = HALLS_LIT[this.hall]; if (!h) return false;
    const q = this.open[this.hall] ? null : [h.fire, ...h.torches].find((t) => Math.abs(p.x - t.x) < 24 && p.y < t.y + 8 && p.y > t.y - 60);
    if (!q) return false;
    this.goThen({ x: q.x, y: q.y + 18 }, () => this.walked());
    return true;
  }

  /** Api, cahaya, dan angin tiap saat. */
  private burn(dt: number): void {
    if (this.paused) return;
    this.clock += dt;
    const time = this.clock, blink = Math.sin(time * 16) > 0;
    this.flares.flat().forEach((f) => {
      // Di mangkuk retak apinya kecil sejak awal dan terus mengecil sampai padam.
      if (f.until > 0 && f.until <= time) { f.until = 0; if (!this.told.fade) { this.told.fade = true; this.hud.murmur(FIRE.fade); } this.fail(); }
      const on = this.lit(f), left = f.until - time, k = f.t.short ? 0.45 + 0.4 * Math.min(1, left / BURN) : 1;
      f.fire.setVisible(on && !(left < 2 && blink)).setScale(1.8 * k);
      f.glow.setVisible(f.fire.visible).setScale(f.size * k);
      if (this.clue?.[1] === f && !on) f.glow.setVisible(blink).setScale(f.size * 0.7);
    });
    this.lane.forEach((q) => { q.fire.setVisible(q.on).setScale(1.8); q.glow.setVisible(q.on); });
    const h = HALLS_LIT[this.hall], closed = !!h && !this.open[this.hall], b = this.brand;
    this.vents.forEach((all, i) => all.forEach((q) => this.blow(q, time, i === this.hall && closed)));
    if (this.held) { b.x = this.pos.x; b.y = this.pos.y; }
    this.hud.layer.classList.toggle('diam', this.held && time > this.shown);
    if (this.fuel > 0 && !this.busy) {
      // Apinya hanya berkurang selama dibawa. Lari membuatnya cepat habis, jadi jarak tempuhnya tetap sama.
      if (this.held) this.fuel -= dt * (this.running() ? 2 : 1);
      // Di samping tungku atau obor yang awet, apinya tetap penuh: tempat menunggu angin reda.
      const by = (p: Point, r: number) => Math.hypot(p.x - this.pos.x, p.y + 6 - this.pos.y) < r;
      if (this.held && h && (by(h.fire, TOUCH + 8) || this.flares[this.hall]!.some((f) => this.lit(f) && !f.t.short && by(f.t, TOUCH)))) this.fuel = FUEL;
      const blown = closed && h.gusts.some((g) => inside(g.box, b) && blowing(g, time));
      if (blown || this.fuel <= 0) this.snuff(blown);
    }
    // Di tangan: di sisi depan badan saat menyamping, di sisi kanan saat menghadap depan atau belakang.
    const left = this.asep.flipX ? -1 : 1, hx = this.held ? this.pos.x + (this.facing === 'side' && this.asep.anims.isPlaying ? 9 * left : 12) : b.x, top = this.held ? this.pos.y - 34 : b.y - 11;
    b.sprite.setVisible(this.hall < 0 || closed || this.held).setFrame(this.held ? 1 : 0).setPosition(Math.round(hx), Math.round(this.held ? this.pos.y - 5 : b.y)).setDepth(this.held ? this.pos.y + 1 : b.y);
    const on = this.fuel > 0 && b.sprite.visible, k = Math.max(0.35, this.fuel / FUEL);
    this.torch.setVisible(on && !(this.fuel < 1.4 && blink)).setScale(0.5 + k * 0.7).setPosition(this.held ? hx : hx + 11, top + 5).setDepth(b.sprite.depth + 0.1);
    this.torchGlow.setVisible(on).setScale((0.5 + k * 0.5) * 1.1).setPosition(b.x, b.y);
    // Yang belum kena cahaya tetap gelap.
    this.night.begin(this.cam);
    HALLS_LIT.forEach((q, i) => { this.night.light(q.fire, 150); if (this.doors[i]!.spill.visible) this.night.light({ x: STAND.x, y: q.door }, 60 + this.doors[i]!.spill.alpha * 80); });
    this.flares.flat().forEach((f) => { if (f.fire.visible) this.night.light(f.t, 78 * f.fire.scaleX); });
    this.lane.forEach((q) => { if (q.on) this.night.light(q.at, 150); });
    if (this.torch.visible) this.night.light(b, 60 + 60 * k);
    this.night.light(this.pos, 70, 0.6); this.night.light({ x: STAND.x, y: LECTERN - 40 }, 250);
    this.night.end(dt);
  }

  /** Kipasnya berputar lebih dulu, lalu gulungan angin turun menyapu lorong. */
  private blow({ g, fans, puffs }: Vent, time: number, live: boolean): void {
    const on = live && blowing(g, time), soon = live && rising(g, time), [, b, , d] = g.box;
    fans.forEach((f) => f.setFrame(on || soon ? Math.floor(time * (on ? 22 : 9)) % 4 : 0));
    puffs.forEach((p, i) => {
      const t = (time * 1.25 + i / puffs.length) % 1, f = fans[i % 2]!, sway = this.calm ? 0 : Math.sin(time * 5 + i * 2) * 5;
      p.setVisible(on).setPosition(Math.round(f.x + sway + (i % 3 - 1) * 9), Math.round(b - 34 + t * (d - b + 26))).setAlpha(Math.sin(Math.PI * t) * 0.8).setScale(0.7 + t * 0.45).setFlipX(i % 3 === 1);
    });
  }

  protected override fit(): void { super.fit(); if (this.closeUp) { this.zoomPx = Math.round(this.zoomPx * CLOSE); this.cameras.main.setZoom(this.zoomPx); } }
  /** Kamera mendekat ke kitab. Berhentinya di kelipatan bulat supaya gambarnya tetap tajam. */
  private async closeIn(): Promise<void> {
    const at = { z: this.zoomPx }, to = Math.round(this.zoomPx * CLOSE);
    await this.step(new Promise<void>((done) => { this.tweens.add({ targets: at, z: to, duration: this.calm ? 1 : 1100, ease: 'Sine.inOut', onUpdate: () => { this.zoomPx = at.z; this.cameras.main.setZoom(at.z); }, onComplete: () => done() }); }));
    this.closeUp = true; this.zoomPx = to; this.cameras.main.setZoom(to);
  }

  protected override blocked(x: number, y: number): boolean { return super.blocked(x, y) || walled(x, y, this.open); }
  protected override drawn(x: number, y: number): boolean { return x < 6 || x > this.W - 6 || y < 96 || y > this.H - 4 || solid(x, y, this.open) || (Math.abs(x - STAND.x) < ALTAR.half && y > LECTERN - ALTAR.deep && y < LECTERN); }

  /** Buka kitabnya, lalu balik lembar demi lembar sampai habis. */
  protected override async meet(n: Npc): Promise<void> {
    if (n === this.brand) return this.grab();
    this.hud.mission(null); n.reach = 0;
    this.focus = null;
    await this.guide(STAND.x, STAND.y);
    this.hud.map.hidden = true;
    this.watch = { x: STAND.x, y: LECTERN - 47 }; this.night.set(0);
    await this.closeIn();
    n.sprite.setFrame(1);
    await this.step(this.say(BEFORE));
    this.dark = 0.2;
    this.book.setVisible(true).setAlpha(0).setY(BOOK.y + 30);
    this.tweens.add({ targets: this.book, alpha: 1, y: BOOK.y, duration: 420, ease: 'Sine.out' });
    await this.rest(620);
    const brief = leaves(save.deeds).length - opened(save.deeds).length;
    for (const [i, who] of opened(save.deeds).entries()) {
      if (who === 'ibu' && brief) await this.skim(brief);
      if (i % 2 && UNEASY[(i - 1) / 2] && who !== 'ibu') { if (i === 1) this.whisper(); this.flicker = 1; await this.step(this.say([{ who: 'asep', text: UNEASY[(i - 1) / 2]! }])); }
      await this.flip(who, !i);
      await this.read(who);
    }
    await this.rest(300);
    sfx('bisu');
    this.closeCard(); this.spread.forEach((p) => p.setVisible(false)); n.sprite.setFrame(0);
    if (!this.calm) this.cameras.main.shake(700, 0.002);
    await this.rest(1200);
    this.hud.map.hidden = false;
    await this.quit('next');
  }

  /** Lembar dibalik dari kiri ke kanan seperti kitab. Lembarnya membawa isi halaman kiri yang lama, dan halaman di bawahnya baru diganti setelah tertutup. Saat kitab baru dibuka, beberapa lembar tersibak sekaligus. */
  private async flip(who: string, first: boolean): Promise<void> {
    const ms = this.calm ? 1 : 1150, tint = save.deeds[PAGES[who]!.deed] === 'bad' ? DARK : PLAIN;
    sfx('lembar');
    this.trace();
    if (first && !this.calm) { this.leaves.slice(1).forEach((q, i) => { void q.turn(760, i * 170); }); await this.rest(430); }
    this.leaves[0]!.lay(tint);
    this.fill(who);
    await this.step(this.leaves[0]!.turn(ms, 0, () => { this.closeCard(); this.pageR.setTint(tint).setVisible(true); }));
    await this.rest(120);
  }

  /** Lembar obrolan opsional tersibak begitu saja, tanpa ditanya satu per satu. */
  private async skim(count: number): Promise<void> {
    sfx('lembar');
    this.trace(); this.leaves[0]!.lay(PLAIN);
    this.tweens.killTweensOf(this.ink);
    [this.disc, this.face, this.title, ...this.ink].forEach((p) => p.setVisible(false)); this.pageL.setTint(PLAIN);
    await this.step(this.leaves[0]!.turn(this.calm ? 1 : 700, 0, () => { this.closeCard(); this.pageR.setTint(PLAIN).setVisible(true); }));
    if (count > 1 && !this.calm) { this.trace(); await this.step(Promise.all(this.leaves.slice(0, count - 1).map((q, i) => q.turn(620, i * 170)))); }
    for (const who of leaves(save.deeds).filter((k) => !opened(save.deeds).includes(k))) { this.earn(who); await this.rest(230); }
    await this.step(this.say([SKIM]));
  }

  /** Salin halaman kiri yang sedang terlihat, untuk ditempel di sisi depan lembar yang dibalik. */
  private trace(): void {
    const c = this.copy.getContext(), x0 = BOOK.x + PAGE.left, y0 = BOOK.y + PAGE.top, css = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    c.setTransform(RES, 0, 0, RES, 0, 0); c.imageSmoothingEnabled = false; c.globalCompositeOperation = 'source-over';
    c.drawImage(this.textures.get('kitab-besar').getSourceImage() as HTMLImageElement, PAGE.left, PAGE.top, PAGE.w, PAGE.h, 0, 0, PAGE.w, PAGE.h);
    if (this.disc.visible) {
      c.globalCompositeOperation = 'multiply'; c.fillStyle = css(this.pageL.tintTopLeft); c.fillRect(0, 0, PAGE.w, PAGE.h); c.globalCompositeOperation = 'source-over';
      c.beginPath(); c.arc(this.disc.x - x0, this.disc.y - y0, 19, 0, Math.PI * 2); c.fillStyle = '#3a2a24'; c.fill(); c.lineWidth = 2; c.strokeStyle = '#b98a3e'; c.stroke();
      const f = this.face.frame; c.drawImage(f.source.image as HTMLImageElement, f.cutX, f.cutY, 40, 31, this.face.x - 20 - x0, this.face.y - 31 - y0, 40, 31);
      c.imageSmoothingEnabled = true; const w = this.title.displayWidth, h = this.title.displayHeight; c.drawImage(this.title.canvas, this.title.x - w / 2 - x0, this.title.y - h / 2 - y0, w, h);
      for (const r of this.ink) { const long = r.width * r.scaleX; c.fillStyle = css(r.fillColor); c.fillRect(r.x - long - x0, r.y - y0, long, 2); }
    }
    this.copy.refresh();
  }

  private fill(who: string): void {
    const page = PAGES[who]!, bad = save.deeds[page.deed] === 'bad';
    this.pageL.setTint(bad ? DARK : PLAIN).setVisible(true);
    this.disc.setVisible(true); this.face.setTexture(page.host, 0).setVisible(true);
    this.title.setText(t(page.title)).setVisible(true);
    this.tweens.killTweensOf(this.ink); // tulisan lembar sebelumnya bisa jadi belum selesai
    this.ink.forEach((r, i) => r.setVisible(true).setSize(150 - ((i * 37) % 46), 2).setScale(0, 1).setFillStyle(bad ? 0x1c0f1e : 0xd29a2e));
  }

  /** Cahaya anggota tubuh keluar dari badan Asep. */
  private summon(k: Light): void {
    sfx('bening');
    this.witness.setFrame(LIGHTS.indexOf(k)).setPosition(this.pos.x, this.pos.y - 20).setScale(0.3).setAlpha(0).setVisible(true);
    this.tweens.add({ targets: this.witness, x: this.pos.x + 34, y: this.pos.y - 30, scale: 1, alpha: 1, duration: this.calm ? 1 : 520, ease: 'Sine.out' });
  }

  /** Kejadiannya diputar di lembar kanan selagi catatannya tertulis di kiri, lalu Asep menanggapi. */
  private async read(who: string): Promise<void> {
    const page = PAGES[who]!, deed = save.deeds[page.deed]!, bad = deed === 'bad';
    this.dark = 0.12;
    this.openCard(page, bad);
    this.ink.forEach((r, i) => this.tweens.add({ targets: r, scaleX: 1, delay: 500 + i * 620, duration: 560 }));
    await this.rest(600);
    await this.step(this.say(page.lines(deed, save.deeds[`${page.deed}-sikap`] === 'bad' ? 'bad' : 'good'), undefined, 1300));
    this.telling = false;
    this.dark = bad ? 0.5 : 0.24;
    const k = bad ? 0 : 1, pick = await this.step(this.ask(bad ? REACT.bad : REACT.good, [page.own[k], page.deny[k], page.jab[k]], ['baik', bad ? 'tengil' : 'netral', bad && who === 'ibu' ? 'netral' : 'tengil']));
    // Soal Ibu, Asep tidak sanggup bercanda; jadi tidak ada yang perlu dikunci.
    if (bad && (pick === 0 || (pick === 2 && who === 'ibu'))) await this.step(this.say([REACT.owned]));
    else if (bad) { await this.gag([page.witness], REACT.gag, () => this.summon(page.need)); this.witness.setVisible(false); await this.step(this.say([REACT.released])); }
    else await this.step(this.say([pick === 0 ? REACT.glad : REACT.modest]));
    this.dark = 0.3;
    this.earn(who);
  }
  /** Amal di lembar itu keluar dari tulisannya dan ikut mengitari Asep. */
  private earn(who: string): void {
    this.join(this.mote(loads(save.deeds, 0, 0).items.find((q) => q.key === who)!, SPINE - 100, BOOK.y + 110, true));
    sfx('taruh');
  }
  /** Selagi kejadiannya diputar, balonnya milik tokoh di dalam gambar. */
  private telling = false;

  private openCard(page: Page, bad: boolean): void {
    this.closeCard();
    const { x: x0, y: y0, w, h } = PICTURE, [hx, hy, cut] = page.hostAt, [ax, ay] = page.asepAt;
    const sx = Math.max(0, Math.min(720 - w, Math.round((hx + ax) / 2 - w / 2))), sy = Math.max(0, Math.min(420 - h, Math.max(hy, ay) - h + 26));
    const put = (x: number, y: number): Point => ({ x: x - sx + x0, y: y - sy + y0 }), hostAt = put(hx, hy), asepAt = put(ax, ay), tint = bad ? 0x9a8fb4 : 0xffeed0;
    const frame = this.add.rectangle(x0 - 2, y0 - 2, w + 4, h + 4, bad ? 0x1c0f1e : 0x8a5f2c).setOrigin(0).setDepth(9505);
    const back = this.add.image(x0 - sx, y0 - sy, page.art).setOrigin(0).setCrop(sx, sy, w, h).setDepth(9506).setTint(tint);
    const host = this.add.sprite(hostAt.x, hostAt.y, page.host, 0).setOrigin(0.5, 1).setDepth(9507 + hy / 1000).setTint(tint).setData('rasa', !bad ? 'senang' : page.host === 'bos' ? 'marah' : 'cemas');
    if (cut) host.setCrop(0, 0, 40, 50 - cut);
    // Asep berbaju lama, menghadap lawan bicaranya.
    const over = Math.abs(hx - ax) < 24, asep = this.add.sprite(asepAt.x, asepAt.y, 'asep', over ? 3 : 7).setFlipX(!over && hx < ax).setOrigin(0.5, 1).setDepth(9507 + ay / 1000).setTint(tint);
    this.card = { parts: [frame, back, host, asep], host, hostAt, asepAt }; this.telling = true;
    this.card.parts.forEach((p) => p.setAlpha(0));
    this.tweens.add({ targets: this.card.parts, alpha: 1, duration: 420 });
  }
  private closeCard(): void { this.card?.parts.forEach((p) => p.destroy()); this.card = null; this.telling = false; }

  protected override headOf(who: Who): Point {
    if (this.card && this.telling) { const p = who === 'asep' ? this.card.asepAt : this.card.hostAt; return this.toScreen(p.x, p.y - 48); }
    return who === 'saksi' ? this.toScreen(this.witness.x, this.witness.y - 14) : super.headOf(who);
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    this.burn(dt);
    if (this.card && this.telling) this.card.host.setFrame(this.calm ? 0 : Math.floor(time / 480) % 2);
  }
}

/** Setelah semua halaman terbaca: yang dizalimi datang menagih, lalu Asep menerima kitabnya. */
export class Hisab2 extends Ruang {
  protected override readonly spill = { x: 340, y: 100 };
  protected override readonly charted = null; // tidak ada yang perlu dicari di ruang ini
  private guest!: Npc;
  private book!: Phaser.GameObjects.Image;
  private glow!: Phaser.GameObjects.Ellipse;
  constructor() { super('hisab2', 600, 480); }

  protected lay(): void {
    this.guest = { who: '', x: 300, y: 112, reach: 0, sprite: this.add.sprite(0, 0, 'kakek-putih', 0).setOrigin(0.5, 1).setVisible(false) };
    this.npcs.push(this.guest);
    this.glow = this.add.ellipse(0, 0, 90, 70, 0xffe9a8, 0.35).setVisible(false);
    this.book = this.add.image(0, 0, 'kitab').setVisible(false).setDepth(9100);
  }

  protected override reset(): void {
    super.reset();
    this.pos = { x: 300, y: 440 };
    this.asep.clearTint();
    this.guest.sprite.setVisible(false); this.book.setVisible(false).setAlpha(1).setScale(1); this.glow.setVisible(false);
    loads(save.deeds, 0, 0).items.forEach((it) => this.mote(it, this.pos.x, this.pos.y - 24, false));
  }

  protected override headOf(who: Who): Point { return who === 'asep' ? super.headOf(who) : this.toScreen(this.guest.x, this.guest.y - 48); }

  protected async story(): Promise<void> {
    playMusic('hisab'); this.stand();
    save.lost = save.burden = 0;
    await this.step(cover(false));
    await this.guide(300, 330);
    await this.step(this.say(SETTLE.open));
    const due = CLAIMS.filter((c) => c.when.some((id) => save.deeds[id] === 'bad')), mum = save.deeds['kenangan-ibu'] === 'bad';
    for (const c of due) await this.claim(c);
    if (!due.length && !mum) { await this.rest(1600); await this.step(this.say(SETTLE.none)); }
    if (mum) {
      this.guest.sprite.setData('rasa', 'cemas');
      await this.arrive2('ibu', 'ibu-putih');
      await this.step(this.say(SETTLE.mum.slice(0, 2)));
      await this.rest(1200);
      await this.step(this.say(SETTLE.mum.slice(2)));
      await this.rest(900);
      await this.depart();
    }
    persist();
    await this.receive();
  }

  private async arrive2(who: Who, art: string): Promise<void> {
    Object.assign(this.guest, { who, x: 300, y: 112 });
    this.guest.sprite.clearTint().setTexture(art, 0).setAlpha(0).setVisible(true);
    this.flicker = 1; // cahayanya berkedip tanpa bunyi, karena penagihnya bisa banyak
    this.watch = { x: 300, y: 278 };
    this.tweens.add({ targets: this.guest.sprite, alpha: 1, duration: 700 });
    await this.lead(this.guest, { x: 300, y: 238 }, 52);
  }
  private async depart(): Promise<void> {
    const out = this.lead(this.guest, { x: 300, y: 112 }, 74);
    this.tweens.add({ targets: this.guest.sprite, alpha: 0, delay: 1400, duration: 600 });
    await out;
    this.guest.sprite.setVisible(false); this.watch = null;
  }

  private async claim(c: Claim): Promise<void> {
    // Kalau orangnya akhirnya ditolong, yang ia tagih hanya ucapan Asep.
    const line: Answer = c.rude && save.deeds[c.when[0]!] !== 'bad' ? c.rude : c;
    this.guest.sprite.setData('rasa', 'marah');
    await this.arrive2(c.who, c.art);
    const pick = await this.step(this.ask(line.say, [line.sorry, SETTLE.quiet, line.jab], ['baik', 'netral', 'tengil']));
    if (pick === 2) await this.gag([], { who: 'asep', text: line.gag });
    if (c.forgive) this.guest.sprite.setData('rasa', 'senang');
    await this.step(this.say([{ who: c.who, text: line.reply[pick]! }]));
    if (!c.forgive) {
      const left = this.motes.filter((q) => q.it.good && q.it.key !== 'ibu' && !q.free).sort((p, q) => p.it.weight - q.it.weight), m = left[0]; // yang paling ringan dulu, sama dengan hitungan di Mizan; kebaikan untuk Ibu tidak pernah diambil
      await (m ? this.taken(m) : this.burdened());
    }
    await this.depart();
  }

  /** Satu cahaya ditarik keluar dari dada Asep dan menyatu dengan orang yang menagihnya. */
  private async taken(m: Mote): Promise<void> {
    save.lost++; m.free = true;
    const from = { x: this.pos.x, y: this.pos.y - 20 }, to = { x: this.guest.x, y: this.guest.y - 22 };
    this.dark = 0.82;
    await this.fly(m.s, from.x, from.y, 420);
    m.s.setDepth(9200);
    this.feel('sakit'); this.pose(0);
    // Tertahan di dada, seperti tidak mau lepas.
    this.tweens.add({ targets: m.s, scale: 1.6, duration: 900, ease: 'Sine.inOut' });
    if (!this.calm) this.tweens.add({ targets: this.pos, x: this.pos.x + 1, duration: 45, yoyo: true, repeat: 9 });
    await this.rest(1000);
    this.feel('takut'); this.pose(0);
    await this.step(this.say([SETTLE.take]));
    sfx('ambil');
    await this.drift(m.s, from, to, 66, 2100, 0);
    this.bloom(to, 0xffe9a8);
    this.tweens.add({ targets: m.s, scale: 0.2, alpha: 0, duration: 420 });
    this.guest.sprite.setTint(0xfff3cc).setData('rasa', '');
    await this.rest(900);
    this.dark = 0.5;
    await this.step(this.say([SETTLE.taken]));
    m.s.setVisible(false); this.feel(''); this.pose(0);
  }

  /** Tidak ada lagi yang bisa diambil: noda gelap keluar dari orang itu dan menempel ke Asep. */
  private async burdened(): Promise<void> {
    save.burden++;
    const from = { x: this.guest.x, y: this.guest.y - 22 }, to = { x: this.pos.x, y: this.pos.y - 22 };
    this.dark = 0.72;
    await this.step(this.say([SETTLE.empty]));
    this.feel('takut'); this.pose(0);
    const blots = [-1, 0, 1].map((k) => this.add.image(from.x + k * 5, from.y + Math.abs(k) * 4, 'pijar', 1).setDepth(9200).setScale(0.2));
    this.tweens.add({ targets: blots, scale: 1.9, duration: 900, ease: 'Back.out' });
    await this.rest(950);
    await this.step(this.say([SETTLE.refuse]));
    this.dark = 0.9; sfx('noda');
    const come = blots.map((b, k) => this.drift(b, { x: b.x, y: b.y }, { x: to.x + (k - 1) * 7, y: to.y + (k % 2) * 6 }, (k - 1) * 74 || 24, 1700 + k * 260, 1));
    for (const c of come) { await c; if (!this.calm) this.cameras.main.shake(150, 0.005); this.feel('sakit'); this.pose(0); }
    this.bloom(to, 0x5a2a4c);
    // Nodanya meresap: badan Asep makin gelap tiap menanggung dosa orang.
    this.stain();
    this.tweens.add({ targets: blots.slice(1), scale: 0.1, alpha: 0, duration: 500, onComplete: () => blots.slice(1).forEach((b) => b.destroy()) });
    this.tweens.add({ targets: blots[0], scale: 1, duration: 500 });
    await this.rest(900);
    this.mote({ key: null, good: false, weight: 1 }, blots[0]!.x, blots[0]!.y, false); blots[0]!.destroy();
    await this.step(this.say([SETTLE.broke]));
    this.dark = 0.5; this.feel(''); this.pose(0);
  }

  private stain(): void { const k = Math.min(3, save.burden), v = 255 - k * 38; this.asep.setTint(((v << 16) | ((v - k * 10) << 8) | Math.min(255, v + 10)) >>> 0); }

  /** Melayang melengkung sambil meninggalkan jejak. `frame` 0 = cahaya, 1 = noda. */
  private async drift(s: Phaser.GameObjects.Image, a: Point, b: Point, bend: number, duration: number, frame: number): Promise<void> {
    const at = { t: 0 }; let last = 0;
    await this.step(new Promise<void>((done) => this.tweens.add({ targets: at, t: 1, duration, ease: 'Sine.inOut', onComplete: () => done(), onUpdate: () => {
      const t = at.t, u = 1 - t, mx = (a.x + b.x) / 2 + bend, my = (a.y + b.y) / 2;
      s.setPosition(u * u * a.x + 2 * u * t * mx + t * t * b.x, u * u * a.y + 2 * u * t * my + t * t * b.y);
      if (this.calm || t - last < 0.045) return;
      last = t;
      const q = this.add.image(s.x, s.y, 'pijar', frame).setDepth(9190).setScale(s.texture.key === 'bola' ? s.scale * 0.8 : s.scale * 0.6).setAlpha(0.75);
      this.tweens.add({ targets: q, alpha: 0, scale: 0.1, y: q.y + (frame ? 9 : -9), duration: 700, onComplete: () => q.destroy() });
    } })));
  }
  /** Lingkaran yang melebar saat sampai. */
  private bloom(p: Point, tint: number): void {
    for (const delay of [0, 170]) { const c = this.add.circle(p.x, p.y, 14).setStrokeStyle(3, tint).setDepth(9180).setScale(0.4); this.tweens.add({ targets: c, scale: 2.6, alpha: 0, delay, duration: 760, onComplete: () => c.destroy() }); }
  }

  private fly(s: Phaser.GameObjects.Image, x: number, y: number, duration = 1100): Promise<void> {
    return this.step(new Promise<void>((done) => this.tweens.add({ targets: s, x, y, duration, ease: 'Sine.inOut', onComplete: () => done() })));
  }

  /** Kitab datang dari depan ke tangan kanan, atau dari belakang; yang belakang menggelap sebelum terlihat tangan mana. */
  private async receive(): Promise<void> {
    const form = deedsForm(save.deeds), good = form === 'rapi', { x, y } = this.pos;
    this.busy = true; this.pose(3); // menghadap cahaya, membelakangi pemain
    await this.rest(900);
    this.book.setPosition(x, good ? 96 : y + 130).setVisible(true).setAlpha(0);
    this.tweens.add({ targets: this.book, alpha: 1, duration: 500 });
    if (good) sfx('nyala'); else this.whisper();
    if (good) {
      this.dark = 0.1; this.glow.setVisible(true);
      await this.fly(this.book, x + 24, y - 24, 2400);
      this.book.setScale(0.5);
      await this.step(this.say(RECEIVE.rapi, (s) => this.pose(s.who ? 0 : 3)));
    } else {
      this.dark = 0.85;
      const come = this.fly(this.book, x, y + 34, 2600);
      await this.step(this.say(RECEIVE.kumal, (s) => { this.feel(s.who ? 'takut' : ''); this.pose(3); }));
      await come;
      await this.step(cover(true));
      sfx('lembar'); await this.rest(700);
      this.feel(''); this.book.setPosition(x, y - 14).setScale(0.5); this.dark = 0.6; this.stand();
      await this.step(cover(false));
    }
    await this.rest(300);
    sfx('bisu'); this.tweens.add({ targets: this.book, scaleX: 0.06, alpha: 0, duration: 700 });
    await this.step(this.say(RECEIVE.end));
    this.glow.setVisible(false);
    await this.rest(300);
    await this.quit('next');
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    this.glow.setPosition(this.book.x, this.book.y).setDepth(this.pos.y - 2);
    const g = this.guest, was = (g.sprite.getData('was') as number | undefined) ?? g.y, dy = g.y - was, step = Math.floor(time / 150) % 4;
    g.sprite.setData('was', g.y).setPosition(Math.round(g.x), Math.round(g.y) - (dy && step % 2 ? 1 : 0)).setDepth(g.y);
    g.sprite.setFrame(dy < -0.01 ? [3, 2, 4, 2][step]! : dy > 0.01 ? step % 2 : this.calm ? 0 : Math.floor(time / 700) % 2);
  }
}
