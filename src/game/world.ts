import Phaser from 'phaser';
import { playMusic, sfx } from '../core/audio';
import type { L } from '../core/i18n';
import { persist, save, type Puzzle } from '../core/store';
import type { Say, Who } from '../content/club';
import { advanceTalk, choose, cover, gloom, makeHud, pain, pauseMenu, root, talk, tone, updateBubble, wait, type Hud, type Kind } from '../ui/gt';
import { MoveHint } from './hint';
import type { Mark, Spot } from './minimap';
import { dash, holdInput, initInput, mouse, readMove } from './input';
import { PLACES } from '../content/places';
import { faces } from './faces';
import type { Rasa } from '../content/wajah';
import { MiniMap } from './minimap';
import { Walker, type Point } from './path';
import { Wake } from './wake';
import { applyLens, ASEP, lens } from './view';

/** `reach` 0 = tidak bisa diajak bicara. `side` > 1 mempersempit jangkauan ke samping, misalnya orang di balik meja. */
export interface Npc { who: string; x: number; y: number; sprite: Phaser.GameObjects.Sprite; reach: number; side?: number; tall?: number; /** Tulisan ajakan, bawaannya "Bicara". */ verb?: L }
/** Wajah Asep; '' = netral. Lembar gambarnya punya enam bingkai per rasa: depan x3 lalu samping x3 (lihat tools/aset_klub.py). */
export type Mood = '' | 'sakit' | 'takut' | 'senang';
const FACED = [0, 1, 2, 6, 7, 8], SHEET = { sakit: 14, takut: 20, senang: 27 } as const;
/** Bingkai pertama jalan ke samping, delapan bingkai per rasa (tools/langkah_asep.py). */
const GAIT = { '': 33, takut: 41, senang: 49, sakit: 57 } as const;
export const FAINT = 26;
const SPEED = 92;
/** Klik atau ketuk dua kali = lari: berapa kali lebih cepat, dan seberapa cepat (ms) serta dekat (piksel layar) kedua ketukannya. */
export const RUN = 1.8;
const TWICE = 500, SAME = 56;
/** Dilempar oleh `step` saat pemain keluar di tengah cerita, supaya sisa ceritanya tidak jalan. */
const GONE = Symbol('gone');

/** Mesin bersama semua alam: gerak Asep, ketuk untuk jalan, kamera, ajakan bicara, dan jeda. Tiap alam mengisi peta dan ceritanya. */
export abstract class World extends Phaser.Scene {
  protected asep!: Phaser.GameObjects.Sprite;
  protected shadow!: Phaser.GameObjects.Ellipse;
  private marker!: Phaser.GameObjects.Text;
  /** Tujuannya ditunjuk satu lekuk tipis yang juga muncul di tepi layar, bukan "!" kecil. */
  protected readonly bigSign: boolean = false;
  private pointer!: Phaser.GameObjects.Graphics;
  /** Orang yang mengajak pergi (teman di kenangan) dan balon ungu di atasnya. */
  protected lure: { npc: Npc; sign: Phaser.GameObjects.Image } | null = null;
  /** Pojok kanan bawah kotak peta dan misi di layar, diukur sesekali. */
  private boxed = { at: 0, x: 0, y: 0 };
  protected npcs: Npc[] = [];
  protected pos = { x: 0, y: 0 };
  protected cam = { x: 0, y: 0 };
  protected zoomPx = 3;
  /** Seberapa jauh kameranya; 1 = alam biasa. */
  protected readonly reach: number = 1;
  protected facing: 'down' | 'up' | 'side' = 'up';
  protected hud!: Hud;
  protected busy = true;
  protected paused = false;
  private mood: Mood = '';
  /** Musiknya diteruskan ke adegan berikutnya. */
  protected readonly carry: boolean = false;
  /** Lembar gambar Asep; susunan bingkainya selalu sama. */
  protected readonly skin: 'asep' | 'asep-putih' = 'asep';
  /** 1 = jalan normal; lebih kecil = terseok. */
  protected pace = 1;
  /** Berapa piksel badan Asep yang tenggelam di balik tanah. */
  protected sink = 0;
  protected near: Npc | null = null;
  protected walker!: Walker;
  /** Wajah bawaan semua orang di tempat ini. */
  protected air: Rasa = '';
  /** Wajah satu orang; tanpa rasa = kembali ke suasana tempatnya. */
  protected wear(who: string, rasa?: Rasa): void { this.npcs.find((n) => n.who === who)?.sprite.setData('rasa', rasa); }
  private route: Point[] = [];
  private visit: Npc | null = null;
  /** Yang dikerjakan begitu sampai, misalnya mendorong peti yang diketuk. */
  private then: (() => void) | null = null;
  private stuck = 0;
  private retarget = 0;
  private ring!: Phaser.GameObjects.Ellipse;
  private area!: HTMLElement;
  private hint!: MoveHint;
  private mini: MiniMap | null = null;
  /** Naik tiap kali cerita dimulai atau ditinggalkan. */
  protected alive = 0;
  protected calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(key: string, protected readonly W: number, protected readonly H: number) { super(key); }

  /** Gambar peta dan tokohnya. */
  protected abstract build(): void;
  /** Kembalikan semua ke keadaan awal cerita. */
  protected abstract reset(): void;
  protected abstract story(): Promise<void>;
  protected abstract blocked(x: number, y: number): boolean;
  protected meet(_: Npc): Promise<void> { return Promise.resolve(); }
  protected goalNpc(): Npc | null { return null; }
  /** Warna tanah di peta kecil, senada dengan latarnya; null = tempat ini tanpa peta. */
  protected readonly charted: string | null = null;
  /** Lebar dunia yang tampak di peta kecil: selebar yang terlihat di layar, jadi perbandingan ukurannya sama dengan di tempatnya. */
  protected get chartView(): number { return 485 * this.reach; }
  /** Halangan yang digambar di peta kecil; bawaannya sama dengan yang menghalangi jalan. */
  protected drawn(x: number, y: number): boolean { return this.blocked(x, y); }
  /** Orang yang masih harus ditemui, ditandai di peta kecil. */
  /** Benda yang perlu dibedakan di peta kecil: bisa diputar atau digeser, permata, dan batu biasa. */
  protected spots(): Spot[] { return []; }
  protected marks(): Mark[] { const n = this.goalNpc(); return n ? [n] : []; }
  /** Ketukan terakhir, dan apakah Asep sedang lari ke tujuannya. */
  private tapped = { x: 0, y: 0, at: -Infinity };
  private rush = false;
  /** Apakah Asep bisa lari di tempat ini. */
  protected readonly canRun: boolean = true;
  private wake!: Wake;
  protected walked(_dist: number): void {}
  /** Asep berjalan tapi tertahan sesuatu ke arah itu. */
  protected bumped(_dx: number, _dy: number, _dt: number): void {}
  /** Benda selain tokoh yang diketuk. True = sudah ditangani. */
  protected tapThing(_p: Point): boolean { return false; }
  protected frame(_time: number, _dt: number): void {}

  create(): void {
    if (!this.anims.exists(this.motion('down'))) this.makeAnims();
    this.build();
    this.shadow = this.add.ellipse(0, 0, 26, 7, 0x0a0820, 0.55).setDepth(-5);
    this.asep = this.add.sprite(0, 0, this.skin, 3).setOrigin(0.5, 1);
    this.marker = this.add.text(0, 0, '!', { fontFamily: '"Alegreya Sans"', fontSize: '64px', fontStyle: 'bold', color: '#ffd675', stroke: '#2a1c10', strokeThickness: 14 }).setOrigin(0.5, 1).setScale(0.25).setDepth(9999).setVisible(false);
    // Menunjuk ke kanan, ujungnya di (12, 0).
    const shape = [[12, 0], [0, -12], [-6, -12], [6, 0], [-6, 12], [0, 12]].map(([x, y]) => new Phaser.Math.Vector2(x!, y!));
    this.pointer = this.add.graphics().setDepth(9999).setVisible(false);
    this.pointer.lineStyle(3, 0x2a1c10, 0.75).strokePoints(shape, true, true).fillStyle(0xe2c07c).fillPoints(shape, true);
    this.ring = this.add.ellipse(0, 0, 16, 8).setStrokeStyle(1.5, 0xffd675).setDepth(-6).setVisible(false);
    this.wake = new Wake(this);
    this.walker = new Walker(this.W, this.H, (x, y) => this.blocked(x, y));
    this.hint = new MoveHint(this, this.calm);
    this.hud = makeHud(() => this.act(), () => this.pause());
    if (this.charted) { this.mini = new MiniMap(this.hud.map, this.walker, this.charted, (x, y) => this.drawn(x, y), this.chartView); this.hud.map.hidden = false; const place = PLACES[this.scene.key]; if (place) this.hud.place(place); }
    this.area = initInput(this.hud.layer, (x, y) => this.tapAt(x, y));
    this.scale.on('resize', () => this.fit());
    this.events.on('postupdate', (time: number) => faces(this, time, this.air));
    this.clear();
    this.scene.sleep();
    this.built();
  }

  /** Dipanggil sekali setelah adegan selesai dibangun. */
  built: () => void = () => {};
  private leave: (how: 'next' | 'menu') => void = () => {};

  /** Mainkan dari awal. 'next' = ceritanya selesai, 'menu' = pemain kembali ke menu. Layar ditinggalkan hitam. */
  play(): Promise<'next' | 'menu'> {
    return new Promise((done) => {
      this.leave = done;
      holdInput(() => this.act(), () => this.pause());
      this.scene.wake();
      applyLens(this.scale, this.reach);
      this.hud.layer.hidden = false;
      this.clear();
      this.run(this.story());
    });
  }

  /** Tunggu satu bagian cerita; berhenti diam-diam kalau pemain sudah pergi. */
  protected async step<T>(part: Promise<T>): Promise<T> {
    const run = this.alive, value = await part;
    if (run !== this.alive) throw GONE;
    return value;
  }

  /** Jeda dalam cerita; ikut menunggu kalau menu jeda sedang terbuka. */
  protected async rest(ms: number): Promise<void> {
    await this.step(wait(ms));
    while (this.paused) await this.step(wait(100));
  }

  /** Jalankan cerita yang memakai `step`. */
  protected run(part: Promise<void>): void { part.catch((e: unknown) => { if (e !== GONE) throw e; }); }

  protected async quit(how: 'next' | 'menu' = 'menu'): Promise<void> {
    this.alive++; this.busy = true; this.halt(); this.hud.prompt(null); this.hud.mission(null); this.hud.note(null); this.hint.hide();
    if (how === 'menu' || !this.carry) playMusic(null);
    if (how === 'menu') tone(false);
    await cover(true);
    pain.style.opacity = gloom.style.opacity = '0';
    this.hud.layer.hidden = true;
    this.scene.sleep();
    this.leave(how);
  }

  private motion(way: 'down' | 'up' | 'side', mood = this.mood): string { return way + mood + (this.skin === 'asep' ? '' : '-putih'); }

  private makeAnims(): void {
    for (const mood of ['', 'sakit', 'takut', 'senang'] as const) for (const [key, frames] of [['down', [1, 0, 2, 0]], ['up', [4, 3, 5, 3]]] as const) {
      this.anims.create({ key: this.motion(key, mood), frames: frames.map((n) => ({ key: this.skin, frame: this.look(n, mood) })), frameRate: 8, repeat: -1 });
    }
    for (const mood of ['', 'sakit', 'takut', 'senang'] as const) this.anims.create({ key: this.motion('side', mood), frames: Array.from({ length: 8 }, (_, i) => ({ key: this.skin, frame: GAIT[mood] + i })), frameRate: 18, repeat: -1 });
    // Mendorong: lembar tersendiri (tools/dorong_asep.py), satu baris per baju.
    (['side', 'down', 'up'] as const).forEach((way, k) => this.anims.create({ key: `dorong-${this.motion(way, '')}`, frames: Array.from({ length: 4 }, (_, i) => ({ key: 'dorong', frame: (this.skin === 'asep' ? 0 : 12) + k * 4 + i })), frameRate: 9, repeat: -1 }));
  }

  private clear(): void {
    this.alive++;
    Object.assign(this, { busy: true, near: null, mood: '', facing: 'up', pace: 1, sink: 0 });
    this.halt();
    pain.style.opacity = gloom.style.opacity = '0';
    this.asep.setAngle(0).setOrigin(0.5, 1).setFlipX(false).stop().setTexture(this.skin, 0);
    this.shadow.setVisible(true);
    this.hud.mission(null); this.hud.note(null); this.hint.hide();
    this.watch = this.focus = null;
    this.wake.clear();
    this.reset();
    this.fit();
    this.cam = this.camTarget();
    this.aimed = this.cam; this.pan = null;
  }

  protected fit(): void {
    this.zoomPx = lens().zoom;
    this.cameras.main.setSize(this.scale.width, this.scale.height).setZoom(this.zoomPx);
  }

  /** Kamera ke tempat tertentu, atau (selama Asep sibuk) ke orang yang diajak bicara; selain itu ke Asep. */
  protected watch: Point | null = null;
  private aimed: Point = { x: 0, y: 0 };
  private pan: { x: number; y: number; t: number; s: number } | null = null;
  protected focus: Point | null = null;

  /** Datangi dan ajak bicara. Barang yang diperiksa tidak menggeser kamera. */
  private visitWith(n: Npc): void {
    this.focus = n.sprite.visible ? n : null;
    this.run(this.meet(n).finally(() => { this.focus = null; }));
  }

  protected camTarget(): Point {
    const eye = this.watch ?? (this.busy ? this.focus : null) ?? this.pos;
    const vw = this.scale.width / this.zoomPx / 2, vh = this.scale.height / this.zoomPx / 2;
    const clamp = (v: number, half: number, total: number) => (half * 2 >= total ? total / 2 : Math.max(half, Math.min(total - half, v)));
    return { x: clamp(eye.x, vw, this.W), y: clamp(eye.y - 24, vh, this.H) };
  }

  /** Titik dunia ke piksel CSS. */
  protected toScreen(x: number, y: number): { x: number; y: number } {
    const k = innerWidth / this.scale.width;
    return { x: ((x - this.cam.x) * this.zoomPx + this.scale.width / 2) * k, y: ((y - this.cam.y) * this.zoomPx + this.scale.height / 2) * k };
  }

  private toWorld(x: number, y: number): Point {
    const k = this.scale.width / innerWidth;
    return { x: (x * k - this.scale.width / 2) / this.zoomPx + this.cam.x, y: (y * k - this.scale.height / 2) / this.zoomPx + this.cam.y };
  }

  /** Tokoh yang bisa diajak bicara di titik itu, termasuk label di atas kepalanya. Yang paling depan menang. */
  private npcAt(p: Point): Npc | null {
    return this.npcs.filter((n) => n.reach && Math.abs(p.x - n.x) < 16 && p.y < n.y + 3 && p.y > n.y - ASEP - (n === this.near ? 16 : 2)).sort((a, b) => b.y - a.y)[0] ?? null;
  }

  /** Panah besar melayang di atas tujuan, atau di tepi layar menunjuk ke arahnya. */
  /** Kamera berjalan pelan ke satu benda selagi cerita menjelaskan. */
  protected async sweep(to: Point, ms: number): Promise<void> {
    const t = this.calm ? 1 : ms, w = (this.watch = { ...(this.watch ?? { x: this.cam.x, y: this.cam.y + 24 }) });
    this.tweens.add({ targets: w, x: to.x, y: to.y, duration: t, ease: 'Sine.inOut' }); await this.rest(t + 80);
  }
  /** Kamera pergi ke satu benda, menunjuknya, lalu diam sebentar. */
  protected async pointOut(p: Point, lift: number, ms: number, stay = 800): Promise<void> { await this.sweep(p, ms); this.cue(p, lift); sfx('taruh'); await this.rest(stay); }
  /** Pengenalan satu jenis puzzle, hanya saat pertama kali ditemui. Baru dicatat setelah selesai ditonton. */
  protected async firstTime(kind: Puzzle, intro: () => Promise<void>): Promise<void> {
    if (save.shown.includes(kind)) return;
    await intro();
    save.shown.push(kind); persist();
  }
  /** Penjelasan tanpa kata: benda-benda penting ditunjuk berurutan, lalu kamera kembali ke Asep. Tiap benda: [tempat, tinggi]. */
  protected async explain(things: readonly (readonly [Point, number])[]): Promise<void> {
    for (const [p, lift] of things) await this.pointOut(p, lift, 1000);
    await this.sweep(this.pos, 1000); this.watch = null;
  }
  /** Tunjuk satu benda dengan dua lingkaran yang melebar. `lift` = tinggi bendanya. */
  protected cue(p: Point, lift = 24): void {
    for (const wait of [0, 260]) { const c = this.add.circle(p.x, p.y - Math.max(6, lift / 2 - 8), 16).setStrokeStyle(3, 0xfff2b8).setDepth(9350).setScale(0.6).setAlpha(0); this.tweens.add({ targets: c, scale: 2.1, alpha: { from: 1, to: 0 }, delay: wait, duration: 760, onComplete: () => c.destroy() }); }
  }

  private aim(time: number): void {
    const goal = this.goalNpc(), on = this.marker.visible && !!goal;
    this.pointer.setVisible(on); this.marker.setAlpha(0);
    if (!on || !goal) return;
    const box = this.hud.map.closest('.pojok')?.getBoundingClientRect(), swing = this.calm ? 0 : Math.abs(Math.sin(time / 260)) * 5;
    // Batas layar, dikurangi tempat tombol jeda di atas.
    const a = this.toWorld(0, 0), b = this.toWorld(innerWidth, innerHeight), top = this.toWorld(0, 76).y + 22;
    const tx = goal.x, ty = goal.y - 26, x = Phaser.Math.Clamp(tx, a.x + 30, b.x - 30), y = Phaser.Math.Clamp(ty, top, b.y - 30);
    const seen = x === tx && y === ty, turn = seen ? Math.PI / 2 : Math.atan2(ty - y, tx - x);
    let gx = x - Math.cos(turn) * swing, gy = y - Math.sin(turn) * swing;
    if (box?.width) { const c = this.toWorld(box.right, box.bottom); if (gx < c.x + 24 && gy < c.y + 22) gx = c.x + 26; }
    this.pointer.setPosition(gx, gy).setRotation(turn);
    this.marker.setPosition(gx, gy + 8); // bidang ketuknya ikut panah
  }

  /** Tanda "!" juga bisa diketuk, terutama saat tujuannya di luar layar. */
  private markedAt(p: Point): Npc | null {
    const m = this.marker, l = this.lure;
    if (l?.sign.visible && Math.hypot(p.x - l.sign.x, p.y - (l.sign.y - 9)) < 13) return l.npc;
    return m.visible && Math.hypot(p.x - m.x, p.y - (m.y - 8)) < (this.bigSign ? 26 : 14) ? this.goalNpc() : null;
  }

  private talkDistance(n: Npc, p: Point): number { return Math.hypot((n.x - p.x) * (n.side ?? 1), n.y - p.y); }

  private tapAt(sx: number, sy: number): void {
    if (this.busy || this.paused) return;
    const now = performance.now(), last = this.tapped, twice = now - last.at < TWICE && Math.hypot(sx - last.x, sy - last.y) < SAME;
    this.tapped = { x: sx, y: sy, at: now };
    this.head(sx, sy);
    // Selagi dadanya sakit (pace < 1) Asep tidak bisa lari.
    this.rush = twice && this.canRun && this.pace >= 1 && this.route.length > 0;
  }

  /** Tentukan tujuan dari titik layar yang diketuk. */
  private head(sx: number, sy: number): void {
    const p = this.toWorld(sx, sy), n = this.npcAt(p) ?? this.markedAt(p);
    if (!n) { if (!this.tapThing(p)) this.goTo(p); return; }
    const route = this.walker.near(this.pos, (q) => this.talkDistance(n, q) < n.reach - 4);
    if (!route) return this.goTo(p);
    this.route = route; this.visit = n; this.stuck = 0;
    this.ring.setPosition(n.x, n.y - 1).setSize(30, 11).setVisible(true);
    if (!route.length) this.arrive();
  }

  private goTo(p: Point): void {
    this.visit = null; this.stuck = 0;
    this.route = this.walker.to(this.pos, p);
    const end = this.route.at(-1);
    this.ring.setVisible(!!end);
    if (end) this.ring.setPosition(end.x, end.y - 1).setSize(16, 8);
  }

  /** Peragakan cara bergerak di samping Asep, sekali saja: hilang begitu ia jalan dan tidak muncul lagi. */
  protected teachMove(): void { if (!save.knowsMove) this.hint.show(this.pos.x, this.pos.y); }

  /** Jalan ke titik itu, lalu kerjakan sesuatu. */
  protected goThen(p: Point, then: () => void): void {
    this.halt();
    this.route = this.walker.to(this.pos, p); this.then = then;
    if (!this.route.length) this.arrive();
  }

  protected halt(): void { this.route = []; this.visit = null; this.then = null; this.stuck = 0; this.rush = this.rush && mouse.held; this.ring.setVisible(false); }

  protected running(): boolean { return !this.busy && this.canRun && this.pace >= 1 && (this.route.length ? this.rush : dash.on); }
  private velocity(): number { return SPEED * this.pace * (this.running() ? RUN : 1); }

  private arrive(): void {
    const n = this.visit, then = this.then;
    this.halt();
    then?.();
    if (n) this.visitWith(n);
  }

  protected headOf(who: Who): Point {
    if (who === 'asep') return this.toScreen(this.pos.x, this.pos.y + this.sink - ASEP);
    const n = this.npcs.find((p) => p.who === who)!;
    return this.toScreen(n.x, n.y - (n.tall ?? ASEP));
  }

  /** Bingkai yang sama dengan wajah sesuai rasa; pose tanpa versi wajah dipakai apa adanya. */
  private look(frame: number, mood = this.mood): number {
    const i = FACED.indexOf(frame);
    return mood && i >= 0 ? SHEET[mood] + i : frame;
  }

  protected feel(mood: Mood): void { this.mood = mood; }

  /** `flip` untuk pose samping yang menghadap kiri. */
  protected pose(frame: number, flip = false): void { this.asep.setFlipX(flip).stop().setTexture(this.skin, this.look(frame)); }

  /** Diam selalu menghadap depan, di adegan mana pun. Tampak samping dan belakang hanya saat bergerak. */
  protected stand(): void { this.pose(0); }

  /** Gambar bergerak ke satu arah. */
  protected stride(dx: number, dy: number): void {
    this.facing = Math.abs(dx) > Math.abs(dy) * 1.1 ? 'side' : dy < 0 ? 'up' : 'down';
    this.asep.setFlipX(this.facing === 'side' && dx < 0).play(this.time.now < this.heave ? `dorong-${this.motion(this.facing, '')}` : this.motion(this.facing), true);
  }

  /** Urutan gambar Asep: biasanya menurut letak kakinya. */
  protected layer(): number { return this.pos.y; }

  /** Di samping benda dorong pada lajur yang sama, Asep selalu digambar di depannya, di mana pun kakinya berpijak dalam petak itu. */
  protected overBeside(things: { depth: number; mid: number; row: number }[], cell: number, row: number): number {
    return things.reduce((d, t) => { const away = Math.abs(t.mid - this.pos.x); return t.row === row && away > cell * 0.4 && away < cell * 1.6 ? Math.max(d, t.depth + 0.4) : d; }, this.pos.y);
  }

  /** Sampai kapan Asep memakai gerakan mendorong. */
  private heave = 0;
  /** Tangannya menempel di benda ke arah itu. */
  protected lean(dx: number, dy: number, ms = 220): void { this.heave = this.time.now + ms; this.stride(dx, dy); this.asep.anims.timeScale = 1; }

  /** Asep sedang mendorong sesuatu walau tidak berpindah. */
  protected pushes(): boolean { return false; }

  private quiet(): void { if (this.asep.anims.isPlaying) this.stand(); this.busy = true; this.halt(); this.hud.prompt(null); this.hint.hide(); }

  /** Cerita yang menuntun Asep ke satu titik, memutari benda. Pemain tidak memegang kendali selama itu. */
  protected async guide(x: number, y: number): Promise<void> {
    this.quiet();
    for (const p of this.walker.to(this.pos, { x, y })) {
      const dx = p.x - this.pos.x, dy = p.y - this.pos.y, d = Math.hypot(dx, dy);
      if (d < 0.5) continue;
      this.stride(dx, dy); this.asep.anims.timeScale = 1;
      await this.step(new Promise<void>((done) => this.tweens.add({ targets: this.pos, x: p.x, y: p.y, duration: (d / SPEED) * 1000, onComplete: () => done() })));
    }
    this.stand();
  }

  /** Tokoh lain berjalan sendiri ke satu titik. */
  protected async lead(n: Npc, to: Point, speed = 46): Promise<void> {
    for (const p of this.walker.to(n, to)) {
      const d = Math.hypot(p.x - n.x, p.y - n.y);
      if (d > 0.5) await this.step(new Promise<void>((done) => this.tweens.add({ targets: n, x: p.x, y: p.y, duration: (d / speed) * 1000, onComplete: () => done() })));
    }
  }

  protected say(lines: Say[], onLine?: (s: Say) => void, hold?: number): Promise<void> {
    this.quiet();
    return talk(lines, (who) => this.headOf(who), onLine, hold);
  }

  /** Seseorang bertanya, pemain memilih. Urutan pilihan diacak kecuali `icons` diisi, dan jawabannya tidak diulang di balon. `plain` = tombolnya putih; warna hanya untuk obrolan dengan tokoh. */
  /** `kinds` = sifat tiap pilihan, yang menentukan warna dan logonya. `mixed` mengacak urutannya. */
  protected async ask(line: Say, options: L[], kinds: Kind[] = [], mixed = false): Promise<number> {
    this.quiet();
    const order = options.map((_, i) => i); if (mixed) order.sort(() => Math.random() - 0.5);
    return order[await choose(line, (who) => this.headOf(who), order.map((i) => options[i]!), order.map((i) => kinds[i] ?? 'netral'))]!;
  }

  private act(): void {
    if (this.paused || advanceTalk()) return;
    if (!this.busy && this.near) this.visitWith(this.near);
  }

  private pause(): void {
    if (this.paused || root.querySelector('.kata, .maju')) return;
    this.paused = true; this.anims.pauseAll(); this.sound.pauseAll();
    pauseMenu(() => { this.paused = false; this.anims.resumeAll(); this.sound.resumeAll(); }, () => void this.quit());
  }

  override update(time: number, delta: number): void {
    let [mx, my] = readMove();
    const dt = Math.min(delta, 50) / 1000;
    const free = !this.busy && !this.paused;
    if (free && (mx !== 0 || my !== 0)) this.halt(); // keyboard, joystick, dan stik mengalahkan ketukan
    else if (free && !this.pushes()) {
      if (mouse.held && mouse.at && time > this.retarget) { this.retarget = time + 110; this.goTo(this.toWorld(...mouse.at)); }
      const to = this.route[0];
      if (to) {
        const dx = to.x - this.pos.x, dy = to.y - this.pos.y, d = Math.hypot(dx, dy), step = this.velocity() * dt;
        // Tepat di titiknya: meleset sepersekian piksel di tepi benda membuat langkah berikutnya tertahan.
        if (d < 0.6) { this.route.shift(); if (!this.blocked(to.x, to.y)) this.pos = { ...to }; }
        else { const k = Math.min(1, d / step) / d; mx = dx * k; my = dy * k; }
        if (!this.route.length) { this.arrive(); mx = my = 0; }
      }
    }
    if (this.pushes()) mx = my = 0; // selama mendorong, Asep ikut maju bersama bendanya
    const before = { ...this.pos };
    const going = !this.busy && !this.paused && (mx !== 0 || my !== 0);
    if (going) {
      if (this.hint.shown) { this.hint.hide(); save.knowsMove = true; persist(); }
      const v = this.velocity(), dx = mx * v * dt, dy = my * v * dt, { x, y } = this.pos;
      if (!this.blocked(x + dx, y)) this.pos.x += dx;
      if (!this.blocked(this.pos.x, y + dy)) this.pos.y += dy;
      this.stride(mx, my);
      this.asep.anims.timeScale = this.running() ? RUN : 1 - (1 - this.pace) * 0.8;
      this.walked(Math.hypot(this.pos.x - x, this.pos.y - y));
      const side = Math.abs(mx) > Math.abs(my);
      if (Math.abs(side ? this.pos.x - x : this.pos.y - y) < 0.01) this.bumped(side ? Math.sign(mx) : 0, side ? 0 : Math.sign(my), dt);
      if (this.route.length) {
        this.stuck = Math.hypot(this.pos.x - before.x, this.pos.y - before.y) < 0.05 ? this.stuck + dt : 0;
        if (this.stuck > 0.3) this.visit && this.talkDistance(this.visit, this.pos) < this.visit.reach ? this.arrive() : this.halt();
      }
    } else if (!this.busy && this.asep.anims.isPlaying && !this.pushes()) this.stand();

    // Kamera dan sprite dibulatkan ke piksel layar supaya tidak bergetar.
    const snap = (v: number) => Math.round(v * this.zoomPx) / this.zoomPx;
    const to = this.camTarget(), far = Math.hypot(to.x - this.cam.x, to.y - this.cam.y);
    // Sasarannya pindah jauh: kamera bergeser halus, mulai pelan dan berhenti pelan. Selain itu ia mengikuti dari dekat.
    if (far > 60 && Math.hypot(to.x - this.aimed.x, to.y - this.aimed.y) > 60) this.pan = { x: this.cam.x, y: this.cam.y, t: 0, s: Math.min(2.3, 0.45 + far / 650) };
    this.aimed = to;
    if (this.pan) {
      const p = this.pan, t = Math.min(1, (p.t += dt / p.s)), e = t * t * t * (t * (6 * t - 15) + 10);
      this.cam = { x: p.x + (to.x - p.x) * e, y: p.y + (to.y - p.y) * e };
      if (t >= 1) this.pan = null;
    } else { const k = 1 - Math.exp(-dt * 9); this.cam.x += (to.x - this.cam.x) * k; this.cam.y += (to.y - this.cam.y) * k; }
    const cx = snap(this.cam.x), cy = snap(this.cam.y);
    this.cameras.main.centerOn(cx, cy);
    const lying = this.asep.angle !== 0;
    // Saat lari badannya terangkat sedikit di tiap langkah lebar.
    const at = this.asep.anims.currentFrame?.index ?? 0, beat = this.facing === 'side' ? Math.ceil(at / 2) : at; // ganjil = kaki terbuka lebar
    const dash = going && this.running(), hop = dash && !this.calm && !this.sink && beat % 2 ? 2 : 0;
    if (!this.calm) this.wake.update(this.paused ? 0 : dt, this.pos, dash ? beat : 0, mx, my, this.sink > 0);
    this.asep.setPosition(snap(this.pos.x), snap(this.pos.y) + this.sink - (lying ? 14 : 0) - hop).setDepth(this.layer()).setCrop(0, 0, this.asep.width, 50 - this.sink);
    this.shadow.setPosition(this.asep.x, this.asep.y + hop - 1);

    if (!this.busy) {
      let best: Npc | null = null, d0 = Infinity;
      for (const n of this.npcs) {
        const d = this.talkDistance(n, this.pos);
        if (d < n.reach && d < d0) { best = n; d0 = d; }
      }
      this.near = best;
      this.hud.prompt(best ? this.toScreen(best.x, best.y - (best.tall ?? ASEP) - 3) : null, best?.verb);
    } else this.hud.prompt(null); // selama cerita berjalan tidak ada ajakan yang tertinggal di layar
    const goal = this.busy ? null : this.goalNpc();
    this.marker.setVisible(!!goal && this.near !== goal);
    this.lure?.sign.setVisible(!this.busy && this.near !== this.lure.npc);
    // Kalau tujuannya di luar layar, tandanya menempel di tepi layar ke arah tujuan.
    const vw = this.scale.width / this.zoomPx / 2, vh = this.scale.height / this.zoomPx / 2, bob = this.calm ? 0 : Math.round(Math.abs(Math.sin(time / 260)) * 3);
    if (this.lure) { const { npc: n, sign } = this.lure; sign.setPosition(Math.round(Phaser.Math.Clamp(n.x, cx - vw + 13, cx + vw - 13)), Math.round(Phaser.Math.Clamp(n.y - ASEP - 2, cy - vh + 22, cy + vh - 12)) - bob);
      // Tertutup kotak peta dan misi: balonnya menempel di sisi kanan kotak itu.
      if (sign.visible) {
        if (time > this.boxed.at) { const r = this.hud.map.closest('.pojok')?.getBoundingClientRect(); this.boxed = { at: time + 300, x: r?.width ? r.right : 0, y: r?.bottom ?? 0 }; }
        const edge = this.toWorld(this.boxed.x, this.boxed.y);
        if (this.boxed.x && sign.x < edge.x + 11 && sign.y - 18 < edge.y) sign.x = Math.round(edge.x + 13);
      } }
    if (goal) {
      this.marker.setPosition(Phaser.Math.Clamp(goal.x, cx - vw + 12, cx + vw - 12), Phaser.Math.Clamp(goal.y - Math.min(ASEP, goal.tall ?? ASEP) - 1, cy - vh + 17, cy + vh - 12) - bob);
    }

    if (this.bigSign) this.aim(time);

    if (!this.hud.layer.hidden) this.mini?.draw(time, this.pos, this.marks(), this.calm, this.spots());
    if (!this.paused) { this.frame(time, dt); this.hint.update(time); }
    if (!this.calm) this.ring.setAlpha(0.65 + 0.35 * Math.sin(time / 130));
    this.area.style.cursor = free && mouse.at && (this.npcAt(this.toWorld(...mouse.at)) ?? this.markedAt(this.toWorld(...mouse.at))) ? 'pointer' : '';
    updateBubble();
  }
}
