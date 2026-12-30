import type Phaser from 'phaser';
import { playMusic, sfx } from '../core/audio';
import { deedsForm, persist, save } from '../core/store';
import { ball, HIDE, HUGE, INTRO, LIFT, MISSION, MUM, MAZE, resultFor, WEIGH, loads, verdict, type Load } from '../content/mizan';
import { MAZES } from '../game/gerbang';
import { Labirin } from '../game/labirin';
import type { Point } from '../game/path';
import type { Npc } from '../game/world';
import { gloom, realmIntro } from '../ui/gt';

/** Ukurannya sama dengan tools/aset_mizan.py: tengah aula, kaki timbangan, engsel palang, dan jarak gantungan piringan dari engsel. */
const MID = 640, FOOT = 384, HUB = { x: MID - 0.5, y: FOOT - 157 }, ARM = 82.5, HANG = 1;
/** Undakan yang dinaiki Asep, dan tempatnya berdiri saat menaruh amal. */
const DAIS = { x0: MID - 172, x1: MID + 172, y0: FOOT - 78, y1: FOOT + 96 }, FRONT = DAIS.y1 + 15, STAND = FOOT + 14;
const PILLARS = [[150, 150], [350, 150], [550, 150], [750, 150], [950, 150], [1150, 150]].flatMap(([y, x]: number[]) => { if (!x || !y) return []; return [{ x, y }, { x: MID * 2 - x, y }]; }), SPEED = 92, TILT = 7.5;
const RAD = Math.PI / 180;
/** Tepi selatan aula; di bawahnya labirin. */
const HALL = MAZES[1].top, FIRST = MAZES[0].top;

/** Amal yang dibawa Asep dari Hisab mengitarinya sampai ke timbangan, naik sendiri ke piringannya, lalu timbangannya bergerak. */
export class MizanScene extends Labirin {
  protected override readonly skin = 'asep-putih';
  protected override readonly charted = '#8b7a5a';
  protected override readonly bigSign = true;
  private beam!: Phaser.GameObjects.Image;
  /** Piringan kiri untuk yang gelap, kanan untuk yang terang. */
  private pans: Phaser.GameObjects.Image[] = [];
  private shades: Phaser.GameObjects.Ellipse[] = [];
  private pillars: Phaser.GameObjects.Image[] = [];
  private rays: Phaser.GameObjects.Polygon[] = [];
  /** Miringnya sekarang, lajunya, dan yang dituju; palangnya berat, jadi berayun dulu sebelum diam. */
  private tilt = { deg: 0, speed: 0, aim: 0 };
  /** Amal yang masih mengitari Asep, dan yang sudah di atas piringan. */
  private motes: { s: Phaser.GameObjects.Sprite; it: Load; free: boolean }[] = [];
  private laid: { s: Phaser.GameObjects.Sprite; side: number; at: Point }[] = [];
  /** Kedua labirin sudah dilewati. */
  private across = false;
  private level = 0;
  protected readonly words = MAZE;
  private dark = 0.1;
  private darkNow = 0.1;
  /** Kamera jauh lebih mundur dari alam biasa, supaya aulanya terasa luas. */
  protected override readonly reach = 1.65;
  constructor() { super('mizan', MID * 2, 2882); }

  protected build(): void {
    this.cameras.main.setBackgroundColor('#0a0806');
    this.add.image(0, 0, 'mizan').setOrigin(0).setDepth(-20);
    this.shades = [-1, 1].map((k) => this.add.ellipse(MID + k * ARM, FOOT - 10, 72, 20, 0x140e08, 0.4).setDepth(-8));
    this.beam = this.add.image(HUB.x, HUB.y, 'mizan-palang').setOrigin(96.5 / 194, 16 / 28).setDepth(FOOT - 2);
    this.add.image(MID - 48, FOOT - 193, 'mizan-tiang').setOrigin(0).setDepth(FOOT - 1);
    this.pans = [-1, 1].map(() => this.add.image(0, 0, 'mizan-piring').setOrigin(0.5, 0).setDepth(FOOT));
    this.pillars = PILLARS.map(({ x, y }) => this.add.image(x, y, 'mizan-pilar').setOrigin(0.5, 1).setFlipX(x > MID).setDepth(y));
    this.rays = [0, 1, 2, 3].map((i) => this.add.polygon(0, 0, [MID - 60 + i * 11, 0, MID + 60 - i * 11, 0, MID + 175 - i * 26, FOOT + 16, MID - 175 + i * 26, FOOT + 16], 0xffe2a0, 0.05).setOrigin(0).setDepth(9000));
    // Bisa didekati dari sepanjang sisi depan undakan.
    this.npcs.push({ who: 'timbangan', x: MID, y: DAIS.y1, sprite: this.add.sprite(MID, DAIS.y1, 'bola', 0).setVisible(false), reach: 60, side: 0.45, tall: 46, verb: WEIGH });
    this.layMaze();
  }

  protected override goalNpc(): Npc | null { return this.across ? this.npcs[0]! : null; }
  protected blocked(x: number, y: number): boolean {
    if (y > HALL - 4) return this.across || y > this.H - 10 || this.mazeBlocks(x, y);
    return x < 30 || x > this.W - 30 || y < 120 || y > this.H - 10 || (x > DAIS.x0 - 9 && x < DAIS.x1 + 9 && y > DAIS.y0 - 2 && y < DAIS.y1 + 7)
      || PILLARS.some((q) => Math.abs(x - q.x) < 50 && y > q.y - 66 && y < q.y + 6);
  }

  protected override drawn(x: number, y: number): boolean {
    if (y > HALL) return this.mazeDrawn(x, y);
    return x < 6 || x > this.W - 6 || (x > DAIS.x0 && x < DAIS.x1 && y > DAIS.y0 && y < DAIS.y1) || PILLARS.some((q) => Math.abs(x - q.x) < 42 && y > q.y - 64 && y < q.y);
  }

  protected reset(): void {
    this.tweens.killAll();
    [...this.motes, ...this.laid].forEach((q) => q.s.destroy()); this.motes = []; this.laid = [];
    this.npcs[0]!.reach = 60;
    this.across = false; this.level = 0; this.hud.layer.classList.add('sepi'); this.resetMaze(); this.walker?.refresh(); this.hud.hint(null);
    this.pos = { x: MID, y: 2836 };
    this.tilt = { deg: 0, speed: 0, aim: 0 };
    this.dark = this.darkNow = 0.1;
    this.pillars.forEach((p) => p.setTint(p.y < 200 || p.y > 900 ? 0x8a8074 : 0xb8ac9a)); this.rays.forEach((r) => r.setAlpha(1));
    this.motes = loads(save.deeds, save.lost, save.burden).items.map((it) => ({ it, free: false, s: this.add.sprite(0, 0, 'bola', ball(it)) }));
  }

  /** Mengetuk timbangan atau undakannya di mana pun = pergi menimbang. */
  protected override tapThing(p: Point): boolean {
    if (!this.across) return this.tapRock(p);
    const n = this.npcs[0]!;
    if (!n.reach || Math.abs(p.x - MID) > 172 || p.y < FOOT - 195 || p.y > DAIS.y1 + 4) return false;
    this.goThen({ x: MID, y: FRONT }, () => this.run(this.meet(n)));
    return true;
  }

  protected async story(): Promise<void> {
    this.hud.layer.hidden = true;
    playMusic('mizan');
    this.watch = { x: MID, y: 362 }; this.cam = this.camTarget();
    await this.step(realmIntro(5, true));
    this.stand();
    await this.rest(500);
    this.watch = null;
    await this.rest(2400); // kamera menyusuri lorong sampai ke Asep
    this.hud.layer.hidden = false;
    await this.step(this.say(INTRO));
    await this.firstTime('labirin', () => this.tour());
    this.hud.mission(MAZE.mission); this.busy = false;
  }

  /** Tanpa kata: pemicu merah yang kosong, lalu gerbang merah yang masih tertutup. */
  private async tour(): Promise<void> {
    const { gate, button } = this.sight(0, 'b');
    for (const [p, lift, ms] of [[button, 24, 1500], [gate, 60, 1200]] as const) { await this.sweep(p, ms); this.cue(p, lift); sfx('taruh'); await this.rest(1300); }
    await this.sweep(this.pos, 1300); this.watch = null;
  }

  protected override walked(): void {
    if (this.busy || this.across) return;
    if (!this.level && this.pos.y < FIRST - 14) { this.level = 1; this.fresh(); }
    if (this.pos.y > HALL - 14) return;
    this.across = true; this.fresh(); this.hud.layer.classList.remove('sepi'); this.walker.refresh(); this.hud.mission(MISSION);
  }

  /** Asep naik ke depan timbangan, lalu amalnya naik satu per satu: yang ringan beruntun, yang paling berat, dan soal Ibu terakhir. */
  protected override async meet(n: Npc): Promise<void> {
    this.busy = true; this.halt(); this.hud.prompt(null);
    this.hud.mission(null); n.reach = 0; this.focus = null; this.hud.map.hidden = true;
    await this.tread(MID, FRONT, SPEED);
    this.watch = { x: MID, y: 362 };
    await this.tread(MID, STAND + 22, SPEED * 0.7, true);
    this.stand();
    await this.step(this.say(HUGE));
    this.pose(3);
    await this.rest(400);
    const mum = this.motes.find((m) => m.it.key === 'ibu') ?? null, rest = this.motes.filter((m) => m !== mum);
    const top = rest.filter((m) => m.it.key).sort((p, q) => q.it.weight - p.it.weight)[0] ?? null, shy = rest.find((m) => !m.it.good && m !== top) ?? null;
    // Yang naik berikutnya selalu dari sisi yang sedang kalah, supaya hasilnya terus berubah-ubah.
    const queue = rest.filter((m) => m !== top && m !== shy); let lead = 0;
    while (queue.length) {
      const i = Math.max(0, queue.findIndex((m) => m.it.good === lead <= 0)), m = queue.splice(i, 1)[0]!;
      lead += m.it.good ? m.it.weight : -m.it.weight;
      await this.rise(m, 480); await this.rest(this.calm ? 200 : 260);
    }
    await this.rest(500);
    if (shy) {
      await this.beside(shy);
      if (await this.step(this.ask(HIDE.ask, [HIDE.go, HIDE.jab], ['baik', 'tengil'])) === 1) {
        this.tweens.add({ targets: shy.s, alpha: 0, scale: 0.3, duration: 300 });
        await this.rest(1000);
        this.tweens.add({ targets: shy.s, alpha: 1, scale: 1, duration: 260 });
        void this.rise(shy, 1200).catch(() => {});
        await this.step(this.say(HIDE.back));
      } else await this.rise(shy, 700);
      this.pose(3);
    }
    if (top) { await this.beside(top); await this.step(this.say([LIFT[top.it.key!]![top.it.good ? 0 : 1]])); this.pose(3); await this.rise(top, 900); }
    if (mum) {
      this.dark = 0.45;
      playMusic(null);
      await this.rest(1100);
      await this.beside(mum);
      this.stand();
      await this.step(this.say([MUM, LIFT.ibu![mum.it.good ? 0 : 1]]));
      this.pose(3);
      await this.rise(mum, 2100);
    }
    await this.weigh();
  }

  /** Satu amal berhenti di depan Asep. */
  private async beside(m: { s: Phaser.GameObjects.Sprite; free: boolean }): Promise<void> { m.free = true; m.s.setDepth(9001); await this.glide(m.s, () => ({ x: this.pos.x + 27, y: this.pos.y - 26 }), 420, 0); }

  /** Amal naik ke piringannya sendiri: kanan untuk yang terang, kiri untuk yang gelap. */
  private async rise(m: { s: Phaser.GameObjects.Sprite; it: Load; free: boolean }, ms: number): Promise<void> {
    const side = m.it.good ? 1 : 0, k = this.motes.filter((q) => q.it.good === m.it.good).indexOf(m), row = Math.floor(k / 4);
    const at = { x: ((k % 4) - 1.5) * 13 + (row % 2 ? 6 : 0), y: 88 - row * 7 + ((k % 4) % 3 ? 3 : 0) };
    m.free = true; m.s.setDepth(9001);
    await this.glide(m.s, () => this.onPan(side, at), ms, 34);
    this.laid.push({ s: m.s, side, at });
    sfx('taruh');
    if (m.it.key !== 'ibu') this.tilt.aim = 6 * Math.tanh(this.laid.reduce((sum, q) => sum + (q.side ? 1 : -1) * (this.motes.find((k) => k.s === q.s)!.it.weight), 0) / 4);
    if (m.it.weight >= 2 && !this.calm) this.cameras.main.shake(140, 0.0012 * m.it.weight);
  }
  private glide(s: Phaser.GameObjects.Sprite, to: () => Point, duration: number, arc: number): Promise<void> {
    const from = { x: s.x, y: s.y }, at = { t: 0 };
    return this.step(new Promise<void>((done) => this.tweens.add({ targets: at, t: 1, duration: this.calm ? 1 : duration, ease: 'Sine.inOut', onComplete: () => done(), onUpdate: () => { const p = to(), t = at.t; s.setPosition(from.x + (p.x - from.x) * t, from.y + (p.y - from.y) * t - Math.sin(t * Math.PI) * arc); } })));
  }

  /** Berjalan ke satu titik, dipakai cerita; `direct` = lurus walau lewat undakan. */
  private async tread(x: number, y: number, speed: number, direct = false): Promise<void> {
    for (const p of direct ? [{ x, y }] : this.walker.to(this.pos, { x, y })) {
      const dx = p.x - this.pos.x, dy = p.y - this.pos.y, d = Math.hypot(dx, dy);
      if (d < 0.5) continue;
      this.stride(dx, dy); this.asep.anims.timeScale = speed / SPEED;
      await this.step(new Promise<void>((done) => this.tweens.add({ targets: this.pos, x: p.x, y: p.y, duration: (d / speed) * 1000, onComplete: () => done() })));
    }
  }

  /** Amal terakhir sudah mendarat: timbangannya berayun ke arah sebaliknya dulu, baru berhenti di hasilnya. */
  private async weigh(): Promise<void> {
    const v = verdict(this.motes.map((m) => m.it)), aim = v === 'good' ? TILT : v === 'bad' ? -TILT : 0;
    save.mizan = v; persist();
    playMusic(null);
    sfx('miring'); this.dark = 0.3;
    const both = this.laid.some((q) => q.side) && this.laid.some((q) => !q.side); // hanya ragu kalau kedua piringannya terisi
    this.tilt.aim = !both ? aim * 0.5 : aim ? -aim * 0.45 : 4;
    await this.rest(1300);
    this.tilt.aim = aim;
    await this.rest(3400);
    if (v !== 'bad') { sfx('nyala'); this.dark = 0; } else { this.dark = 0.62; this.feel('takut'); }
    if (v === 'even') this.dark = 0.3;
    this.stand();
    await this.step(this.say(resultFor(v, deedsForm(save.deeds) === 'rapi')));
    await this.rest(700);
    await this.depart();
  }
  /** Urusan timbangannya selesai: cahayanya padam, lalu langsung pindah alam. */
  private async depart(): Promise<void> {
    this.feel('');
    this.dark = 0.8;
    this.tweens.add({ targets: this.rays, alpha: 0, duration: 900 });
    await this.rest(1000);
    this.hud.map.hidden = false;
    await this.quit('next');
  }

  /** Ujung palang di sisi itu, tempat piringannya bergantung. */
  private hook(side: number): Point { const k = side ? 1 : -1, r = this.tilt.deg * RAD; return { x: HUB.x + k * ARM * Math.cos(r), y: HUB.y + k * ARM * Math.sin(r) - HANG }; }
  private onPan(side: number, at: Point): Point { const h = this.hook(side); return { x: h.x + at.x, y: h.y + at.y }; }

  protected override frame(time: number, dt: number): void {
    const q = this.tilt;
    if (this.calm) q.deg += (q.aim - q.deg) * (1 - Math.exp(-dt * 6));
    else { q.speed += ((q.aim - q.deg) * 24 - q.speed * 3) * dt; q.deg += q.speed * dt; }
    this.beam.setAngle(q.deg);
    this.pans.forEach((p, side) => {
      const h = this.hook(side), low = h.y - HUB.y;
      p.setPosition(h.x, h.y); this.shades[side]!.setPosition(h.x, FOOT - 10).setScale(1 + low / 60, 1 + low / 60);
    });
    this.laid.forEach((q, i) => { const p = this.onPan(q.side, q.at); q.s.setPosition(p.x, p.y).setDepth(FOOT + 0.1 + q.at.y / 1000 + i / 1e5); });
    const ring = this.motes.filter((m) => !m.free);
    ring.forEach((m, i) => {
      const a = (i / ring.length) * Math.PI * 2 + (this.calm ? 0 : time / 2600);
      m.s.setPosition(Math.round(this.pos.x + Math.cos(a) * 46), Math.round(this.pos.y - 20 + Math.sin(a) * 20)).setDepth(this.pos.y + (Math.sin(a) > 0 ? 1 : -1)).setAlpha(this.across ? 1 : 0.32); // samar di labirin, supaya batu dan tombolnya terlihat
    });
    this.darkNow += (this.dark - this.darkNow) * (1 - Math.exp(-dt * 2.5));
    gloom.style.opacity = this.darkNow.toFixed(2);
    this.hud.murmurAt(this.headOf('asep')); this.mazeFrame(time, dt);
    const p = this.toScreen(this.watch ? (this.watch.y > 600 ? this.watch.x : MID) : this.pos.x, this.watch ? (this.watch.y > 600 ? this.watch.y : HUB.y + 90) : this.pos.y - 18);
    gloom.style.setProperty('--gx', `${Math.round(p.x)}px`); gloom.style.setProperty('--gy', `${Math.round(p.y)}px`);
  }
}
