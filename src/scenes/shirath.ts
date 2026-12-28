import type Phaser from 'phaser';
import { playMusic, sfx } from '../core/audio';
import { deedsForm, save } from '../core/store';
import { ALONG, CROSSING, HOT, MISSION, REACH, SLIP, SPENT, START, WHICH, type Fate } from '../content/shirath';
import type { Point } from '../game/path';
import { MOMENT, Passers, type Pass } from '../game/passers';
import { World } from '../game/world';
import { cover, gloom, realmIntro, tone } from '../ui/gt';

/** Panjang jembatan, tempat pijakannya, dan letak gua api yang disembunyikan di bawah peta (tools/aset_shirath.py). */
const W = 3600, WALK = 267, FROM = 150, TO = W - 250, FALL = W - 760, CAVE = 600;
const PACE: Record<Fate, number> = { good: 1.35, even: 0.72, bad: 0.58 };
/** Orang yang menyeberang di depan Asep: jarak awal, laju, dan barisnya di lembar `selamat` (tampak samping, tersenyum). */
const OTHERS = [[430, 70, 2], [980, 66, 1]] as const;
/** Letak Asep saat tiap golongan mendahuluinya. */
const PASSING: readonly [number, Pass][] = [[330, 'kilat'], [740, 'angin'], [1150, 'kuda'], [1560, 'burung']];
/** Yang gemetar, dan yang zalim: letak awal, laju, dan barisnya di lembar `gentar`. Keduanya baru melangkah saat Asep sudah dekat. */
const SHAKY = { x: 2290, v: 11, row: 0, wake: 1900 }, UNJUST = { x: 2690, v: 26, row: 1, wake: 2290, near: 210 };
/** Lama tulisan di bawah layar, dalam detik. */
const NOTE = 4.6;

/** Asep menyeberang sendiri. Hasil timbangannya yang menentukan ringan atau beratnya langkah, bukan ketangkasan pemain. */
export class ShirathScene extends World {
  protected override readonly skin = 'asep-putih';
  protected override readonly reach = 1.5;
  private sky!: Phaser.GameObjects.Image;
  private chasm: Phaser.GameObjects.Image[] = [];
  private cave!: Phaser.GameObjects.Image;
  private people: { s: Phaser.GameObjects.Sprite; v: number; row: number; x: number }[] = [];
  private passers!: Passers;
  private passed = 0;
  private now: Pass = 'kilat';
  private sounded = true;
  private shaky!: Phaser.GameObjects.Sprite;
  private unjust!: Phaser.GameObjects.Sprite;
  /** 0 = berjalan, lalu detik sejak ia goyah; -1 = sudah selesai. */
  private slipping = 0;
  private slipAt = 0;
  private falling = false;
  /** Asep sendiri yang jatuh: badannya memakai pose jatuh dan terombang-ambing. */
  private diving = false;
  /** Kemiringan badannya selagi jatuh, derajat. */
  private tip = { v: 0 };
  private shakyAt = 0;
  private toldShaky = false;
  private noteLeft = 0;
  /** Detik sejak golongan terakhir mulai muncul. */
  private wait = 0;
  /** Sejauh mana Asep sudah melangkah; ia tidak bisa mundur. */
  private best = 0;
  private embers: Phaser.GameObjects.Rectangle[] = [];
  private eye: Point = { x: 0, y: 0 };
  private fate: Fate = 'even';
  private told = 0;
  private over = false;
  private dark = 0;
  private darkNow = 0;
  constructor() { super('shirath', W, CAVE + 608); }

  protected build(): void {
    this.cameras.main.setBackgroundColor('#12080c');
    this.sky = this.add.image(0, 0, 's-langit').setOrigin(0).setDepth(-40);
    this.chasm = [0, 1, 2, 3].map(() => this.add.image(0, 218, 's-jurang').setOrigin(0).setDepth(-30));
    for (let x = 0; x < W; x += 96) this.add.image(x, 264, 's-bilah').setOrigin(0).setDepth(-20);
    this.add.image(W - 760, 0, 's-ujung').setOrigin(0).setDepth(9000);
    this.cave = this.add.image(0, CAVE, 's-api').setOrigin(0).setDepth(-10).setVisible(false);
    this.people = OTHERS.map(([x, v, row]) => ({ x, v, row, s: this.add.sprite(x, WALK, 'selamat', row * 7).setOrigin(0.5, 1).setDepth(100).setTint(0xc4bcd2) }));
    this.add.image(0, 263, 's-tepi').setOrigin(0).setDepth(-19);
    this.shaky = this.add.sprite(0, WALK, 'gentar', SHAKY.row * 7).setOrigin(0.5, 1).setDepth(110);
    this.unjust = this.add.sprite(0, WALK, 'gentar', UNJUST.row * 7).setOrigin(0.5, 1).setDepth(110);
    this.passers = new Passers(this, WALK);
    this.embers = Array.from({ length: 34 }, (_, i) => this.add.rectangle(0, 0, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? 0xff9a4a : 0xe2553a).setDepth(-15));
  }

  protected blocked(x: number, y: number): boolean { return x < Math.max(40, this.best - 1) || x > TO + 12 || Math.abs(y - WALK) >= 4; }

  protected reset(): void {
    this.tweens.killAll();
    this.fate = save.mizan ?? 'even';
    this.pos = { x: FROM, y: WALK };
    this.people.forEach((p, i) => { p.x = OTHERS[i]![0]; p.s.setVisible(true); });
    this.diving = false; this.tip = { v: 0 }; this.asep.setOrigin(0.5, 1); this.best = 0; this.passers.stop(); this.passed = this.slipping = this.noteLeft = 0; this.wait = 0; this.sounded = true; this.falling = this.toldShaky = false; this.shakyAt = SHAKY.x;
    this.shaky.setPosition(SHAKY.x, WALK); this.unjust.setVisible(true).setOrigin(0.5, 1).setPosition(UNJUST.x, WALK).setAngle(0).setDepth(110);
    this.cave.setVisible(false); this.asep.setAlpha(1).setScale(1);
    this.told = 0; this.over = false; this.dark = this.darkNow = this.fate === 'bad' ? 0.25 : 0.08;
    this.eye = { x: FROM + 150, y: WALK };
    this.watch = this.eye;
  }

  protected async story(): Promise<void> {
    this.hud.layer.hidden = true;
    playMusic('shirath');
    await this.step(realmIntro(6, true));
    this.stand();
    await this.rest(600);
    this.hud.layer.hidden = false;
    await this.step(this.say(START));
    this.best = this.pos.x;
    this.pace = PACE[this.fate];
    this.hud.mission(MISSION); this.busy = false;
  }

  /** Ketukan di mana pun = berjalan di jembatan ke arah itu. */
  protected override tapThing(p: Point): boolean {
    this.goThen({ x: Math.max(this.pos.x, Math.min(TO + 6, p.x)), y: WALK }, () => {});
    return true;
  }

  protected override walked(): void {
    if (this.busy || this.over) return;
    this.best = Math.max(this.best, this.pos.x);
    const { x } = this.pos, k = (x - FROM) / (TO - FROM);
    if (this.fate === 'bad' && x > FALL) { this.over = true; this.run(this.fall()); return; }
    if (x >= TO) { this.over = true; this.run(this.arriveHome()); return; }
    const go = PASSING[this.passed];
    if (go && x > go[0] && !this.passers.active) { this.passed++; this.sounded = false; this.now = go[1]; this.passers.start(go[1]); }
    const next = ALONG[this.fate][this.told];
    if (next && k > next.at) { const spent = this.fate === 'bad' && this.told === 1 && deedsForm(save.deeds) === 'rapi'; this.told++; this.run(this.speak(spent ? SPENT : next.say)); }
  }

  /** Langkahnya terhenti sebentar; yang berat amalnya sempat goyah dulu. */
  private async speak(line: (typeof START)[number]): Promise<void> {
    this.busy = true; this.halt();
    if (this.fate === 'bad') {
      this.feel('takut'); this.stand(); sfx('miring');
      this.dark = Math.min(0.6, this.dark + 0.1);
      if (!this.calm) { this.cameras.main.shake(260, 0.003); this.asep.setAngle(-7); this.tweens.add({ targets: this.asep, angle: 0, duration: 420, ease: 'Back.out' }); }
      await this.rest(450);
      this.pace *= 0.93;
    }
    this.stand();
    await this.step(this.say([line]));
    this.busy = false;
  }

  /** Tulisan di bawah layar yang hilang sendiri; Asep tetap bisa berjalan. */
  private tell(line: (typeof START)[number]): void { this.hud.note(line.text); this.noteLeft = NOTE; }

  /** Yang mendahului Asep, yang gemetar, dan yang jatuh. Semuanya terjadi selagi Asep berjalan. */
  private others(time: number, dt: number): void {
    const { x } = this.pos, was = this.passers.active;
    this.passers.update(dt, x, this.calm);
    if (was && !this.sounded && (this.wait += dt) > MOMENT[this.now]) {
      this.sounded = true; this.wait = 0; this.tell(CROSSING[this.now]);
      if (this.now === 'kilat') { sfx('nyala'); if (!this.calm) this.cameras.main.shake(260, 0.004); } else if (this.now === 'kuda') sfx('kuda');
    }
    if (this.noteLeft > 0 && (this.noteLeft -= dt) <= 0) this.hud.note(null);
    if (!this.busy && !this.asep.angle) { this.asep.setScale(this.passers.sx, this.passers.sy); this.asep.y -= this.passers.lift; } else this.asep.setScale(1);

    const near = this.shaky.x - x, tread = (row: number, ms: number) => row * 7 + [1, 0, 2, 0][Math.floor(time / ms) % 4]!;
    if (x > SHAKY.wake) {
      // Dua langkah kecil, lalu berhenti gemetar.
      const go = time % 2600 < 1500; if (go) this.shakyAt += SHAKY.v * 1.7 * dt;
      this.shaky.setFrame(go ? tread(SHAKY.row, 260) : SHAKY.row * 7).setPosition(Math.round(this.shakyAt + (this.calm ? 0 : Math.sin(time / 26) * (go ? 0.6 : 1.1))), WALK);
      if (!this.toldShaky && near < 130) { this.toldShaky = true; this.tell(CROSSING.jalan); }
    }
    if (this.slipping < 0 || x < UNJUST.wake) return;
    const u = this.unjust;
    if (!this.slipping) {
      u.x += UNJUST.v * dt; u.setFrame(tread(UNJUST.row, 170));
      if (u.x - x < UNJUST.near) { this.slipping = 0.001; sfx('miring'); this.slipAt = u.x; }
      return;
    }
    // Goyah, kehilangan pijakan, lalu jatuh berputar ke jurang.
    const t = (this.slipping += dt), f = t - 0.95;
    if (f < 0) { u.setFrame(UNJUST.row * 7 + 1).setPosition(this.slipAt + Math.sin(t * 16) * 2.5, WALK).setAngle(Math.sin(t * 9) * (6 + t * 12)); return; }
    if (!this.falling) { this.falling = true; sfx('jatuh'); this.tell(CROSSING.zalim); u.setOrigin(0.5, 0.5).setDepth(-16); }
    u.setFrame(UNJUST.row * 7 + (Math.floor(time / 90) % 2) + 1).setPosition(this.slipAt + 6 + f * 22, WALK - 25 - Math.sin(Math.min(1, f / 0.3) * Math.PI) * 7 + f * f * 330).setAngle(14 + f * 150);
    if (f > 1.1) { u.setVisible(false); this.slipping = -1; if (!this.busy && !this.over) this.run(this.speak(WHICH)); }
  }

  private async arriveHome(): Promise<void> {
    this.busy = true; this.halt(); this.hud.mission(null); this.hud.note(null); this.passers.stop();
    this.feel('senang'); this.stand();
    await this.step(this.say(REACH));
    this.stride(1, 0); this.asep.anims.timeScale = 0.7;
    this.tweens.add({ targets: this.pos, x: W - 60, duration: 2600 }); this.tweens.add({ targets: this.asep, alpha: 0, delay: 900, duration: 1500 });
    await this.rest(1500);
    tone(true); playMusic(null);
    await this.step(cover(true));
    await this.rest(500);
    await this.quit('next');
  }

  /** Jembatannya tidak putus: Asep yang kehilangan pijakan, lalu jatuh ke gua api. Hanya sebatas jatuh. */
  private async fall(): Promise<void> {
    this.busy = true; this.halt(); this.hud.mission(null); this.hud.note(null); this.passers.stop();
    this.watch = { ...this.eye };
    this.feel('takut'); this.stand(); sfx('miring');
    this.cameras.main.shake(this.calm ? 0 : 420, 0.004);
    await this.rest(650);
    this.pose(9);
    await this.step(this.say(SLIP));
    this.diving = true; this.shadow.setVisible(false); playMusic(null, true, { gap: 160 }); sfx('terjun');
    // Terpelanting ke depan dulu, lalu jatuh miring menjauhi jembatannya.
    this.tweens.add({ targets: this.tip, v: 48, duration: 900, ease: 'Quad.out' });
    this.tweens.add({ targets: this.pos, x: this.pos.x + 92, duration: 1150 });
    this.tweens.add({ targets: this.pos, y: WALK - 14, duration: 170, ease: 'Quad.out' });
    await this.step(new Promise<void>((done) => this.tweens.add({ targets: this.pos, y: 560, delay: 170, duration: 980, ease: 'Quad.in', onComplete: () => done() })));
    await this.step(cover(true));
    // Latarnya pindah ke gua api.
    this.cave.setVisible(true); this.dark = this.darkNow = 0;
    this.watch = { x: 540, y: CAVE + 330 }; this.pos = { x: 540, y: CAVE + 40 }; this.tip = { v: -16 }; this.tweens.add({ targets: this.tip, v: 18, duration: 1900, ease: 'Sine.inOut', yoyo: true, repeat: -1 }); this.cam = this.camTarget();
    sfx('api'); playMusic('neraka', true, { ease: 900 });
    if (!this.calm) this.cameras.main.shake(320, 0.003);
    this.tweens.add({ targets: this.pos, y: CAVE + 330, duration: 3400, ease: 'Sine.out' });
    await this.step(cover(false));
    await this.rest(500);
    await this.step(this.say(HOT, undefined, 1500));
    this.tweens.killTweensOf(this.pos);
    this.tweens.add({ targets: this.pos, y: CAVE + 600, duration: 1200, ease: 'Quad.in' }); this.tweens.add({ targets: this.asep, alpha: 0, delay: 700, duration: 500 });
    await this.rest(900);
    await this.quit('next');
  }

  protected override frame(time: number, dt: number): void {
    const vw = this.scale.width / this.zoomPx, left = this.cam.x - vw / 2, deep = this.cave.visible;
    this.eye.x = this.pos.x + Math.min(150, vw * 0.18);
    if (!deep) this.others(time, dt);
    // Langit dan jurang bergeser lebih pelan daripada jembatannya.
    // Berputar di tengah badan, bukan di telapak kakinya.
    if (this.diving) { this.asep.stop().setFlipX(false).setTexture('terjun-asep', this.calm ? 0 : Math.floor(time / 110) % 4).setCrop().setOrigin(0.5, 0.5).setAngle(this.tip.v); this.asep.y -= 25; }
    const wide = Math.max(this.sky.width, vw); this.sky.setVisible(!deep).setScale(wide / this.sky.width, 1).setX(left - (left / Math.max(1, W - vw)) * (wide - vw));
    const span = this.chasm[0]!.width, off = left * 0.45, first = off + Math.floor((left - off) / span) * span;
    this.chasm.forEach((c, i) => c.setVisible(!deep).setX(Math.round(first + i * span)));
    this.people.forEach((p) => {
      p.x += p.v * dt; if (p.x > W - 80) p.s.setVisible(false);
      // Selama pembuka, yang sudah keluar layar datang lagi dari belakang, jadi jembatannya tidak pernah kosong.
      if (this.hud.layer.hidden && !deep && this.best === 0 && p.x > left + vw + 30) p.x = left - 30;
      p.s.setPosition(Math.round(p.x), WALK).setFrame(p.row * 7 + [1, 0, 2, 0][Math.floor(time / 150 + p.row) % 4]!).setAlpha(Math.min(1, Math.max(0, (W - 90 - p.x) / 260)));
    });
    this.embers.forEach((e, i) => {
      const t = this.calm ? 0 : time, h = deep ? 500 : 230, k = ((t * (0.018 + (i % 5) * 0.004) + i * 61) % h) / h;
      e.setPosition(left + ((i * 137 + Math.sin(t / 900 + i) * 9) % vw + vw) % vw, (deep ? CAVE + 590 : 515) - k * h).setAlpha(Math.sin(k * Math.PI) * 0.8);
    });
    this.darkNow += (this.dark - this.darkNow) * (1 - Math.exp(-dt * 2));
    gloom.style.opacity = (deep ? 0 : Math.min(0.85, this.darkNow + this.passers.shade)).toFixed(2);
    const p = this.toScreen(this.pos.x, WALK - 20);
    gloom.style.setProperty('--gx', `${Math.round(p.x)}px`); gloom.style.setProperty('--gy', `${Math.round(p.y)}px`);
  }
}
