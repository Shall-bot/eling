import Phaser from 'phaser';
import { dimMusic, playMusic, sfx } from '../core/audio';
import type { L } from '../core/i18n';
import { deedsForm, newGrave, persist, record, save } from '../core/store';
import { World } from '../game/world';
import type { Point } from '../game/path';
import { cover, gloom, realmIntro, tone } from '../ui/gt';
import { FIGURE, FORM, RETURN, WAITING } from '../content/kenangan';
import { ANGELS, B, LEAVE, NARROW, SCREAM, STUCK, UNTIL, WAKE, WIDE } from '../content/barzakh';
import { DECIDING, QUESTIONS } from '../content/questions';

const W = 480, H = 270;
/** Isi liang di gambar makam: tengahnya dan ukurannya. */
const PIT = { x: 240.5, y: 140, w: 75, h: 22 };
const START = { x: 240, y: 148 };
/** Jarak pandang dari liang: FAR = seluruh makam terlihat, NEAR = hanya liang dan kedua obornya. */
const FAR = 250, NEAR = 84, FADE = 34;
/** Mulut obor, tempat apinya berpijak. */
const TORCH = [[203, 93], [277, 93]] as const;

/**
 * Alam kubur. `play`: Asep terbangun di liang, ditanya Munkar dan Nakir, lalu kuburnya melebar atau menyempit.
 * `showForm`: setelah semua kenangan, kembali ke kubur yang sama dan sosok amalnya mendapat wujud.
 */
export class BarzakhScene extends World {
  private room = { w: PIT.w, h: PIT.h, lit: 0 };
  /** 0 = terang, 1 = gelap merapat. */
  private dark = { v: 0 };
  private sight = { r: FAR };
  private sightDrawn = -1;
  private sightMap!: { canvas: Phaser.Textures.CanvasTexture; image: Phaser.GameObjects.Image; px: ImageData; dist: Float32Array };
  /** 1 = pembuka alam: kamera menutup layar dan makamnya terang. 0 = adegan biasa. */
  private prologue = { v: 0 };
  private bright!: Phaser.GameObjects.Image;
  private fires: Phaser.GameObjects.Sprite[] = [];
  private halos: Phaser.GameObjects.Image[] = [];
  private introOnly = false;
  private wasIntro = false;
  private rim: Record<string, Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite> = {};
  private floor!: Phaser.GameObjects.Rectangle;
  private shade!: Phaser.GameObjects.TileSprite;
  private soil!: Phaser.GameObjects.TileSprite;
  private beam!: Phaser.GameObjects.Image;
  private dawn!: Phaser.GameObjects.Image;
  private petals: Phaser.GameObjects.Ellipse[] = [];
  private motes: Phaser.GameObjects.Rectangle[] = [];
  /** Sosok amal: tetap samar sampai semua kenangannya dilihat. */
  private figure = { a: 0, solid: 0 };
  private form: 'rapi' | 'kumal' | null = null;
  private halo!: Phaser.GameObjects.Image;
  private figureShadow!: Phaser.GameObjects.Ellipse;
  /** Bagian yang dimainkan: seluruh cerita kubur, atau hanya kembalinya setelah kenangan. */
  private part: 'awal' | 'akhir' = 'awal';
  private tried = 0;
  private waited = 0;
  private found: () => void = () => {};

  /** Liangnya sempit. */
  protected override readonly canRun = false;

  constructor() { super('barzakh', W, H); }

  protected build(): void {
    this.cameras.main.setBackgroundColor('#050e11');
    this.add.image(0, 0, 'makam').setOrigin(0).setDepth(-20);
    this.buildRoom();
    // Cahaya berbutir bertingkat seperti pixel art, bukan gradasi halus. Kecil untuk liang, besar untuk kubur yang lapang.
    this.beam = this.glow('cahaya', 170, 96, 0.5).setDepth(-9);
    this.dawn = this.glow('lapang', 720, 460, 0.62).setDepth(-8);
    this.buildIntro();
    this.motes = Array.from({ length: 16 }, () => this.add.rectangle(0, 0, 1, 1, 0xfff0a0).setDepth(900));
    // Kelopak kamboja, bunga makam, berjatuhan hanya di kubur yang lapang.
    this.petals = Array.from({ length: 22 }, (_, i) => this.add.ellipse(0, 0, 4, 3, i % 3 ? 0xfff6e2 : 0xffdf8a).setDepth(901));
    this.npcs = (['munkar', 'nakir'] as const).map((who, i) => {
      const x = i ? 311 : 170, y = 164;
      return { who, x, y, reach: 0, tall: 76, sprite: this.add.sprite(x, y, 'malaikat').setOrigin(0.5, 1).setDepth(y) };
    });
    this.npcs.push({ who: 'amal', x: 290, y: 160, reach: 0, tall: 64, sprite: this.add.sprite(290, 160, 'sosok').setOrigin(0.5, 1).setDepth(160) });
    this.halo = this.glow('amal-cahaya', 116, 116, 0.8).setDepth(-7);
    this.figureShadow = this.add.ellipse(290, 160, 26, 7, 0x0a0820, 0.55).setDepth(-6);
  }

  /** Makam terang untuk pembuka, api obor yang bergerak, dan gelap yang menyempitkan pandangan. */
  private buildIntro(): void {
    this.bright = this.add.image(0, 0, 'terang').setOrigin(0).setDepth(-5);
    if (!this.anims.exists('api')) this.anims.create({ key: 'api', frames: 'api', frameRate: 11, repeat: -1 });
    this.halos = TORCH.map(([x, y], i) => this.glow(`obor${i}`, 62, 62, 0.5).setPosition(x, y - 5));
    this.fires = TORCH.map(([x, y], i) => {
      const f = this.add.sprite(x, y, 'api').setOrigin(0.5, 1);
      return this.calm ? f : f.play({ key: 'api', startFrame: i * 3 });
    });
    const canvas = this.textures.createCanvas('pandang', W, H)!, px = canvas.getContext().createImageData(W, H), dist = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      dist[y * W + x] = Math.hypot((x - PIT.x) / 1.35, y - PIT.y + 12);
      px.data.set([5, 14, 17, 0], (y * W + x) * 4); // warna yang sama dengan latar di luar makam
    }
    this.sightMap = { canvas, px, dist, image: this.add.image(0, 0, 'pandang').setOrigin(0).setDepth(-3) };
  }

  /** Gambar ulang gelapnya hanya saat jarak pandangnya berubah. Tepinya berbutir bertingkat, sama dengan tepi makamnya. */
  private drawSight(): void {
    const r = Math.round(this.sight.r), { canvas, px, dist, image } = this.sightMap;
    if (r === this.sightDrawn) return;
    this.sightDrawn = r;
    image.setVisible(r < FAR);
    if (r >= FAR) return;
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const k = Math.floor(((dist[i]! - r) / FADE) * 6 + BAYER[(y % 4) * 4 + (x % 4)]! / 16) / 6;
      px.data[i * 4 + 3] = k <= 0 ? 0 : k >= 1 ? 255 : k * 255;
    }
    canvas.getContext().putImageData(px, 0, 0); canvas.refresh();
  }

  /** Saat pembuka, obor tampil di atas makam terang; setelahnya di bawah kubur yang bisa melebar menutupinya. */
  private layFires(front: boolean): void { this.halos.forEach((h) => h.setDepth(front ? -4.5 : -19)); this.fires.forEach((f) => f.setDepth(front ? -4 : -18)); }

  /** Pembuka alam 1: papan di atas makam yang hidup, lalu pandangan menyempit ke liang, lalu Asep muncul. */
  private async intro(): Promise<void> {
    await this.step(realmIntro(1, true));
    const ms = this.calm ? 1 : 2100;
    this.tween(this.sight, { r: NEAR }, ms, 'Cubic.inOut');
    this.tween(this.bright, { alpha: 0 }, ms, 'Cubic.in');
    // Kamera baru mundur setelah tepi makamnya tertutup gelap, supaya gambarnya tidak terlihat terpotong.
    this.tweens.add({ targets: this.prologue, v: 0, delay: ms * 0.58, duration: ms * 0.42, ease: 'Sine.inOut' });
    await this.rest(ms + 350);
    this.layFires(false);
    this.sink = 46; this.pose(9); this.asep.setVisible(true);
    this.tween(this, { sink: 9 }, 520, 'Back.out');
    await this.rest(650);
    this.hud.layer.hidden = false;
  }

  /** Hanya pembukanya, untuk pintasan ?pembuka. */
  async showIntro(): Promise<void> { this.introOnly = true; await this.play(); this.introOnly = false; }

  /** Kembali ke kubur setelah kenangan: sosok amal mendapat wujudnya. */
  async showForm(): Promise<'next' | 'menu'> { this.part = 'akhir'; const how = await this.play(); this.part = 'awal'; return how; }

  private glow(key: string, w: number, h: number, strength: number): Phaser.GameObjects.Image {
    const c = this.textures.createCanvas(key, w, h)!, g = c.getContext(), px = g.createImageData(w, h);
    const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], STEPS = 9;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot((x - w / 2) / (w / 2), (y - h / 2) / (h / 2)), v = Math.max(0, 1 - d) ** 1.25;
      const k = Math.floor(v * STEPS + BAYER[(y % 4) * 4 + (x % 4)]! / 16) / STEPS;
      px.data.set([255, 232, 178, 255 * strength * k], (y * w + x) * 4);
    }
    g.putImageData(px, 0, 0); c.refresh();
    return this.add.image(PIT.x, PIT.y, key).setBlendMode(Phaser.BlendModes.ADD);
  }

  /** Bibir batu dirakit dari potongan gambar liang, jadi ukurannya bisa berubah tanpa merenggangkan piksel. */
  private buildRoom(): void {
    const tex = this.textures.get('liang');
    const part: Record<string, [number, number, number, number]> = {
      tl: [0, 0, 15, 17], tr: [75, 0, 15, 17], bl: [0, 31, 15, 12], br: [75, 31, 15, 12],
      top: [30, 0, 15, 10], bottom: [45, 32, 15, 11], left: [0, 16, 8, 15], right: [82, 16, 8, 15], band: [8, 10, 75, 11],
    };
    for (const [k, r] of Object.entries(part)) if (!tex.has(k)) tex.add(k, 0, ...r);
    for (const k of ['top', 'bottom', 'left', 'right']) this.rim[k] = this.add.tileSprite(0, 0, 15, 15, 'liang', k).setOrigin(0).setDepth(-13);
    for (const k of ['tl', 'tr', 'bl', 'br']) this.rim[k] = this.add.image(0, 0, 'liang', k).setOrigin(0).setDepth(-12);
    this.floor = this.add.rectangle(0, 0, 1, 1, 0x070e19).setOrigin(0).setDepth(-11);
    this.shade = this.add.tileSprite(0, 0, 75, 11, 'liang', 'band').setOrigin(0).setDepth(-11);
    this.soil = this.add.tileSprite(0, 0, 1, 1, 'tanah').setOrigin(0).setDepth(-10);
  }

  private layRoom(): void {
    const w = Math.round(this.room.w), h = Math.round(this.room.h), x = Math.round(PIT.x - w / 2), y = Math.round(PIT.y - h / 2), r = this.rim;
    const strip = (k: string, sx: number, sy: number, sw: number, sh: number) => (r[k] as Phaser.GameObjects.TileSprite).setPosition(sx, sy).setSize(Math.max(1, sw), Math.max(1, sh));
    strip('top', x + 7, y - 10, w - 14, 10); strip('bottom', x + 7, y + h, w - 14, 11);
    strip('left', x - 8, y + 6, 8, h - 7); strip('right', x + w, y + 6, 8, h - 7);
    r.tl!.setPosition(x - 8, y - 10); r.tr!.setPosition(x + w - 7, y - 10);
    r.bl!.setPosition(x - 8, y + h - 1); r.br!.setPosition(x + w - 7, y + h - 1);
    this.floor.setPosition(x, y).setSize(w, h);
    this.shade.setPosition(x, y).setSize(w, 11);
    this.soil.setPosition(x, y).setSize(w, h).setAlpha(this.room.lit);
    // Pola tanah tetap menempel di dunia saat kuburnya melebar.
    this.soil.tilePositionX = x; this.soil.tilePositionY = y;
  }

  protected reset(): void {
    this.tweens.killAll();
    Object.assign(this.room, { ...PIT, lit: 0 }); this.dark.v = 0;
    this.pos = { ...START }; this.sink = 9; this.pace = 0.6; this.facing = 'down';
    this.tried = this.waited = 0;
    this.npcs.forEach((n) => n.sprite.setAlpha(0));
    const back = this.part === 'akhir', amal = this.npcs[2]!;
    Object.assign(this.figure, { a: back ? 1 : 0, solid: 0 }); this.form = null;
    amal.x = back ? 290 : 330; amal.who = 'amal'; amal.sprite.setTexture('sosok', 0);
    this.halo.setAlpha(0);
    this.beam.setAlpha(0); this.dawn.setAlpha(0);
    this.sight.r = back ? NEAR : FAR; this.prologue.v = back ? 0 : 1; this.bright.setAlpha(back ? 0 : 1);
    this.asep.setVisible(back);
    this.layFires(!back);
    this.layRoom();
  }

  /** Selama pembuka, makamnya menutup seluruh layar dan liangnya digeser ke atas papan. */
  protected override fit(): void {
    super.fit();
    const v = this.prologue.v;
    if (!v) return;
    const cover = Math.max(this.zoomPx, this.scale.width / W, this.scale.height / H);
    this.zoomPx += (cover - this.zoomPx) * v;
    this.cameras.main.setZoom(this.zoomPx);
  }

  protected override camTarget(): Point { return { x: W / 2, y: H / 2 + Math.max(0, H - this.scale.height / this.zoomPx) / 2 * this.prologue.v }; }

  protected blocked(x: number, y: number): boolean {
    const { w, h } = this.room;
    return Math.abs(x - PIT.x) > w / 2 - 12 || y < PIT.y - h / 2 + 11 || y > PIT.y + h / 2 - 1;
  }

  protected async story(): Promise<void> {
    if (this.part === 'akhir') return this.ending();
    newGrave();
    this.hud.layer.hidden = true;
    playMusic('grave');
    this.feel('takut');
    await this.intro();
    if (this.introOnly) { await this.rest(900); return this.quit(); }
    await this.step(this.say(WAKE, (s) => this.pose(s === WAKE[0] ? 9 : 0)));
    this.hud.note(B.goOut);
    const out = new Promise<void>((r) => { this.found = r; });
    this.busy = false;
    await this.step(out);
    this.hud.note(null);
    await this.step(this.say(STUCK, () => this.pose(9)));
    await this.angelsCome();
    const right = await this.questions();
    const wide = DECIDING.every((id) => right.has(id));
    save.grave = wide ? 'wide' : 'narrow'; persist();
    await this.step(this.say(LEAVE, () => this.fadeAngels(0)));
    await this.change(wide);
    await this.step(this.say(wide ? WIDE : NARROW, (s) => { if (s.who) this.pose(wide ? 0 : 9); }));
    await this.rest(500);
    await this.deedsCome(wide);
    save.chapter = 'memory'; persist();
    tone(true); // larut ke warna kenangan
    await this.quit('next');
  }

  /** Amalnya datang sebagai bayangan samar, lalu mengajak melihat hidup yang sudah lewat. */
  private async deedsCome(wide: boolean): Promise<void> {
    const n = this.npcs[2]!;
    if (!wide) this.tween(this.dark, { v: 0.8 }, 1500);
    this.tween(this.figure, { a: 1 }, 1800); this.tween(n, { x: 290 }, 2200, 'Sine.out');
    await this.rest(700);
    await this.step(this.say(FIGURE, () => this.stand()));
    await this.rest(300);
  }

  /** Bayangan samar itu terisi dari kaki ke kepala: rapi bercahaya atau kumal, menurut perbuatan pemain di kenangannya. */
  private async ending(): Promise<void> {
    const wide = save.grave === 'wide', form = deedsForm(save.deeds), neat = form === 'rapi', n = this.npcs[2]!;
    if (!wide) { this.feel('takut'); playMusic('grave'); }
    this.pose(wide ? 0 : 9);
    await this.change(wide, true);
    if (!wide) this.dark.v = 0.8;
    await this.step(cover(false));
    tone(false);
    await this.step(this.say(RETURN, () => this.stand()));
    await this.rest(300);
    this.form = form; n.sprite.setTexture(`amal-${form}`, 2);
    const ms = this.calm ? 1 : 2400;
    this.tween(this.figure, { solid: 1 }, ms, 'Linear');
    if (neat) { this.tween(this.halo, { alpha: 1 }, ms); this.tween(this.dark, { v: wide ? 0 : 0.45 }, ms); } else { this.tween(this.dawn, { alpha: wide ? 0.45 : 0 }, ms); this.tween(this.dark, { v: wide ? 0.5 : 0.88 }, ms); }
    playMusic(neat ? 'lapang' : 'grave');
    dimMusic(0.4); sfx(form); // bunyinya memuncak tepat saat wujudnya tuntas
    await this.rest(ms + 700);
    dimMusic(1);
    n.who = form;
    this.feel(neat ? 'senang' : 'takut');
    await this.step(this.say(FORM[form], () => this.stand()));
    await this.rest(500);
    // Musiknya merunduk supaya jeritannya terdengar jelas.
    await this.step(this.say(UNTIL[wide ? 'wide' : 'narrow'], (s) => { if (s === SCREAM) { this.pose(9); dimMusic(0.25); sfx('jerit'); if (!this.calm) this.cameras.main.shake(900, 0.0016); } }));
    dimMusic(1);
    await this.step(this.say(WAITING));
    await this.quit('next');
  }

  private async angelsCome(): Promise<void> {
    this.tween(this.dark, { v: 0.6 }, 1400);
    await this.rest(700);
    await this.step(this.say(ANGELS, (s) => { if (!s.who) this.fadeAngels(1); else this.pose(9); }));
  }

  private fadeAngels(alpha: number): void {
    this.npcs.slice(0, 2).forEach((n, i) => {
      if (alpha) n.sprite.setY(n.y + 7);
      this.tweens.add({ targets: n.sprite, alpha, y: alpha ? n.y : n.y + 7, duration: this.calm ? 1 : 1100, delay: i * 250, ease: 'Sine.out' });
    });
  }

  /** Mengembalikan pertanyaan yang dijawab benar. */
  private async questions(): Promise<Set<string>> {
    const right = new Set<string>();
    for (const [i, q] of QUESTIONS.entries()) {
      // Teks diambil saat dibaca, jadi tetap benar kalau bahasa diganti.
      const text: L = { id: `${q.ask}\n${q.gloss.id}`, en: `${q.ask}\n${q.gloss.en}` };
      this.pose(0);
      const picked = await this.step(this.ask({ who: i % 2 ? 'nakir' : 'munkar', text }, [q.right, ...q.wrong], [], true));
      const ok = picked === 0;
      if (ok) { right.add(q.id); record(`kubur-${q.id}`, 'good'); }
      this.pose(ok ? 0 : 9);
      if (!ok) sfx('salah');
      this.tween(this.dark, { v: Phaser.Math.Clamp(this.dark.v + (ok ? -0.11 : 0.1), 0.05, 0.92) }, 700);
      this.tween(this.beam, { alpha: ok ? Math.min(1, this.beam.alpha + 0.2) : Math.max(0, this.beam.alpha - 0.2) }, 700);
      if (!ok && !this.calm) this.cameras.main.shake(260, 0.0025);
      await this.rest(1100); // tanda benar atau salah hanya cahaya, wajah, dan bunyi; tidak ada tulisan
    }
    return right;
  }

  private async change(wide: boolean, now = false): Promise<void> {
    const ms = this.calm || now ? 1 : 2600, view = { w: this.scale.width / this.zoomPx, h: this.scale.height / this.zoomPx };
    const even = (v: number) => Math.ceil(v / 2) * 2;
    if (wide) {
      playMusic('lapang'); // musik mencekam berganti tenang saat kubur melapang
      this.feel(''); this.pose(0);
      this.tween(this.dark, { v: 0 }, ms); this.tween(this, { sink: 0 }, ms * 0.6);
      this.tween(this.sight, { r: FAR }, ms * 0.8, 'Sine.inOut');
      this.tween(this.dawn, { alpha: 1 }, ms); this.tween(this.beam, { alpha: 0 }, ms);
      this.tween(this.room, { w: even(view.w) + 41, h: even(view.h) + 40, lit: 1 }, ms, 'Sine.inOut');
    } else {
      this.tween(this.dark, { v: 0.96 }, ms); this.tween(this.beam, { alpha: 0 }, 400);
      this.tween(this.room, { w: 35 }, ms, 'Sine.in'); this.tween(this.pos, { ...START }, 500);
      if (!this.calm && !now) this.cameras.main.shake(ms, 0.0016);
    }
    await this.rest(ms + 250);
  }

  private tween(targets: object, to: object, duration: number, ease = 'Sine.out'): void {
    this.tweens.add({ targets, ...to, duration: this.calm ? 1 : duration, ease });
  }

  protected override walked(dist: number): void { this.tried += dist; if (this.tried > 75) this.found(); }

  protected override frame(time: number, dt: number): void {
    if (!this.busy && (this.waited += dt) > 14) this.found(); // tidak ada yang macet walau pemain diam
    this.sink = Math.round(this.sink);
    this.shadow.setVisible(this.sink === 0);
    this.layRoom();
    this.drawSight();
    if (this.prologue.v || this.wasIntro) this.fit();
    this.wasIntro = this.prologue.v > 0;
    if (!this.calm) this.halos.forEach((h, i) => h.setAlpha(0.7 + 0.1 * Math.round(3 * Math.sin(time / 90 + i * 2) * Math.sin(time / 233 + i))));
    this.npcs.slice(0, 2).forEach((n, i) => { if (n.sprite.alpha === 1 && !this.calm) n.sprite.y = n.y + Math.round(Math.sin(time / 700 + i * 2)); });
    const amal = this.npcs[2]!;
    amal.sprite.setPosition(Math.round(amal.x), amal.y + (this.calm ? 0 : Math.round(Math.sin(time / 800)))).setFrame(this.calm ? 0 : Math.floor(time / 620) % 2).setAlpha(this.figure.a * (this.calm ? 0.7 : 0.62 + 0.16 * Math.sin(time / 420) * Math.sin(time / 170)));
    const { solid } = this.figure;
    if (this.form) amal.sprite.setY(amal.y).setAlpha(Math.min(1, 0.7 + solid)).setFrame(solid < 1 ? 2 + Math.min(5, Math.floor(solid * 6)) : this.calm ? 0 : Math.floor(time / 620) % 2);
    this.halo.setPosition(amal.x, amal.y - 24);
    this.figureShadow.setPosition(amal.x, amal.y).setAlpha(solid * 0.55);
    this.motes.forEach((m, i) => {
      const a = i * 2.4, r = 40 + (i * 37) % 170;
      m.setPosition(Math.round(PIT.x + Math.cos(a) * r + Math.sin(time / 1900 + i) * 6), Math.round(PIT.y + Math.sin(a) * r * 0.55 + Math.cos(time / 1500 + i * 2) * 5));
      const seen = Phaser.Math.Clamp((this.sight.r + FADE / 2 - Math.hypot((m.x - PIT.x) / 1.35, m.y - PIT.y + 12)) / 12, 0, 1);
      m.setAlpha(seen * (this.calm ? 0.5 : 0.45 + 0.45 * Math.sin(time / 600 + i * 1.7)));
    });
    this.petals.forEach((p, i) => {
      const s = this.calm ? 0 : time / 1000, y = ((i * 47 + s * (9 + (i % 4) * 3)) % 340) - 35;
      p.setPosition(Math.round(((i * 83 - s * 7 + Math.sin(s + i) * 6) % 640 + 640) % 640 - 80), Math.round(y)).setAlpha(this.dawn.alpha * 0.9);
    });
    const p = this.toScreen(this.pos.x, this.pos.y - 18);
    gloom.style.setProperty('--gx', `${Math.round(p.x)}px`); gloom.style.setProperty('--gy', `${Math.round(p.y)}px`);
    gloom.style.opacity = this.dark.v.toFixed(3);
  }
}
