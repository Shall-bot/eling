import type { Rasa } from '../content/wajah';
import Phaser from 'phaser';
import { playMusic, sfx } from '../core/audio';
import { deedsForm, save } from '../core/store';
import type { L } from '../core/i18n';
import type { Say } from '../content/club';
import { M } from '../content/mahsyar';
import type { Point } from '../game/path';
import { ASEP, lens } from '../game/view';
import { World, type Npc } from '../game/world';
import { cover } from '../ui/gt';

export const W = 1536, H = 1152;
/** Satu orang di kerumunan. `who` = baris di umat.png: 0-11 tampak depan/belakang, 12-25 tampak samping menghadap kanan. */
export interface Body { s: Phaser.GameObjects.Image; x: number; y: number; who: number; frame: number; sink: number; puddle: Phaser.GameObjects.Image | null }
export const FRONT = 0, BACK = 2;
/** Orang yang sama di umat.png: [baris tampak depan/belakang, baris tampak samping]. Hanya mereka yang bisa berjalan ke segala arah. */
export const LOOKS = [[7, 16], [9, 17], [1, 18], [11, 19], [4, 14], [3, 15], [0, 20], [2, 21], [5, 22], [6, 23], [8, 24], [10, 25]] as const;
/** Gambar orang yang sedang berjalan ke (dx, dy): hadap dan langkahnya mengikuti arah geraknya. */
export function walkFrame(b: Body, look: readonly [number, number], dx: number, dy: number, beat: number): void {
  const side = Math.abs(dx) > Math.abs(dy), row = look[side ? 1 : 0];
  b.s.setFlipX(side && dx < 0).setFrame(row * 7 + (side ? [1, 0, 2, 0] : dy > 0 ? [5, 0, 6, 0] : [3, 2, 4, 2])[beat % 4]!);
}
/** Setelah sekian kali gagal, tombol petunjuk muncul. */
const PATIENCE = 5;
/** Kedalaman keringat Asep menurut matahari dan amalnya: semata kaki atau sepinggang. */
/** Setengah lebar dan tinggi inti matahari, sebelum tahap 1 sampai tahap 3 (tahap 1-3 sama dengan API di tools/aset_mahsyar.py). */
const SUN = [[42, 19], [62, 30], [82, 41], [102, 52]] as const;
const SWEAT = { rapi: [0, 0, 4, 5], kumal: [0, 0, 8, 13] } as const;

/** Pecahan tetap untuk nomor apa pun, supaya kerumunannya sama tiap kali. */
export const seed = (n: number) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

/** Padang Mahsyar: kamera jauh, kerumunan ratusan orang, dan matahari yang makin dekat. Tiap area mengisi teka-tekinya. */
export abstract class Padang extends World {
  protected override readonly skin = 'asep-putih';
  protected override readonly carry: boolean = true;
  protected override readonly charted: string = '#e2c68f';
  /** 1 = matahari baru didekatkan, 3 = paling dekat. */
  protected abstract readonly stage: 1 | 2 | 3;
  /** Matahari sudah di tempatnya sejak awal area, tanpa adegan turun. */
  protected readonly settled: boolean = false;
  /** Tanah bergetar pelan saat matahari turun. */
  protected readonly quake: boolean = true;
  protected bodies: Body[] = [];
  protected sun!: Phaser.GameObjects.Image;
  private glare!: Phaser.GameObjects.Image;
  private heat!: Phaser.GameObjects.Rectangle;
  private puddle!: Phaser.GameObjects.Image;
  private crest!: Phaser.GameObjects.Triangle;
  protected arrow!: Phaser.GameObjects.Triangle;
  private near1 = { v: 0 };
  /** Asep sedang di tengah kerumunan, jadi diberi tanda kecil di atas kepalanya. */
  protected lost = false;
  protected fails = 0;
  /** Tempat tujuan, ditandai "!"; bukan orang. */
  protected exit: Npc | null = null;
  /** 0 = kamera biasa padang, 1 = sejauh-jauhnya. */
  protected far = { v: 0 };

  protected override readonly bigSign = true;
  protected override readonly reach = 1.5;

  constructor(key: string, wide = W) { super(key, wide, H); }

  protected get form(): 'rapi' | 'kumal' { return deedsForm(save.deeds); }

  protected build(): void {
    this.cameras.main.setBackgroundColor('#f4deb0');
    this.add.image(0, 0, 'padang').setOrigin(0).setDepth(-20);
    if (this.W > W) this.add.image(W, 0, 'padang').setOrigin(0).setFlipX(true).setDepth(-20); // tanahnya disambung dengan bayangan cerminnya
    this.lay();
    this.puddle = this.add.image(0, 0, 'keringat', 0).setOrigin(0.5, 0.5).setVisible(false);
    this.crest = this.add.triangle(0, 0, 0, 0, 12, 0, 6, 8, 0xffd675).setStrokeStyle(2, 0x2a1c10).setDepth(9400).setVisible(false);
    this.arrow = this.add.triangle(0, 0, 0, 0, 0, 22, 17, 11, 0xffd675).setStrokeStyle(2, 0x2a1c10).setDepth(9400).setVisible(false);
    this.heat = this.add.rectangle(0, 0, this.W, H, 0xffc890).setOrigin(0).setDepth(9600).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.glare = this.add.image(0, 0, 'matahari').setOrigin(0.5, 0).setDepth(9690);
    this.sun = this.add.image(0, 0, 'api1', 0).setOrigin(0.5, 0).setDepth(9700);
  }
  /** Isi area: kerumunan, batu, dan benda teka-tekinya. */
  protected abstract lay(): void;
  protected override air: Rasa = 'cemas';

  protected person(x: number, y: number, who: number, frame: number, sink = 0): Body {
    const s = this.add.image(x, y, 'umat', who * 7 + frame).setOrigin(0.5, 1).setDepth(y);
    if (sink) s.setCrop(0, 0, 40, 50 - sink).setY(y + sink);
    const puddle = sink ? this.add.image(x, y, 'keringat', (x * 7) % 4 | 0).setDepth(y + 0.1).setTint(0xf4fbff) : null;
    const b = { s, x, y, who, frame, sink, puddle };
    this.bodies.push(b);
    return b;
  }

  /** Penuhi semua tempat yang diizinkan dengan orang yang berdiri rapat. */
  protected fill(allowed: (x: number, y: number) => boolean): void {
    for (let r = 0, y = 40; y < H + 44; r++, y += 23) for (let c = 0, x = 4 + (r % 2) * 13; x < this.W + 20; c++, x += 26) {
      const k = r * 97 + c, px = Math.round(x + seed(k) * 8 - 4), py = Math.round(y + seed(k + 0.5) * 7 - 3);
      if (!allowed(px, py)) continue;
      const side = seed(k + 0.3) < 0.3, who = side ? 12 + Math.floor(seed(k + 0.7) * 10) : Math.floor(seed(k + 0.7) * 12);
      const b = this.person(px, py, who, side ? 0 : seed(k + 0.9) < 0.36 ? BACK : FRONT, this.wetness(k));
      if (side && seed(k + 0.11) < 0.5) b.s.setFlipX(true);
    }
  }
  /** Keringat tiap orang berbeda-beda, makin dalam saat matahari makin dekat. */
  protected wetness(k: number): number { return this.stage === 1 ? 0 : Math.round(seed(k + 0.21) ** 2 * (this.stage === 2 ? 11 : 17)); }

  protected override fit(): void {
    this.zoomPx = lens().zoom;
    if (this.far.v) this.zoomPx += (Math.max(this.scale.width / W, this.scale.height / H) - this.zoomPx) * this.far.v;
    this.cameras.main.setSize(this.scale.width, this.scale.height).setZoom(this.zoomPx);
  }

  protected reset(): void {
    this.tweens.killAll();
    this.fails = 0; this.lost = false; this.exit = null; this.far.v = 0; this.near1.v = this.settled ? this.stage : this.stage - 1;
    this.sink = SWEAT[this.form][this.near1.v]!;
    this.hud.layer.classList.toggle('sepi', !this.npcs.length); // tidak ada yang bisa diajak bicara, jadi tanpa tombol bicara
    this.arrow.setVisible(false); this.hud.redo(null); this.hud.hint(null); this.hud.murmur(null);
  }

  protected override goalNpc(): Npc | null { return this.exit; }
  protected goal(x: number, y: number): Npc { return { who: 'tujuan', x, y, reach: 0, sprite: this.asep }; }

  /** Tirai terbuka, matahari turun satu tingkat, lalu ceritanya. */
  protected async dawn(lines: Say[], open = true): Promise<void> {
    this.stand();
    playMusic('mahsyar');
    if (open) await this.step(cover(false));
    await this.rest(300);
    sfx('terik');
    if (!this.calm && this.quake) this.cameras.main.shake(2600, 0.0011);
    this.tweens.add({ targets: this.near1, v: this.stage, duration: 2700, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this, sink: SWEAT[this.form][this.stage]!, duration: 2700 });
    await this.rest(1900);
    await this.step(this.say(lines));
  }

  /** Level lanjutan: mataharinya sudah di tempatnya, satu kalimat saja, lalu langsung main. */
  protected async enter(lines: Say[], mission: L): Promise<void> {
    this.hud.layer.hidden = false;
    this.stand(); playMusic('mahsyar');
    await this.step(cover(false));
    await this.rest(400);
    await this.step(this.say(lines));
    this.hud.mission(mission);
    this.busy = false;
  }

  /** Satu kali gagal. Petunjuk baru ditawarkan setelah lima kali. */
  protected failed(): void { if (++this.fails >= PATIENCE) this.hud.hint(() => { if (!this.busy) this.help(); }); }
  /** Tunjukkan langkah berikutnya. */
  protected help(): void {}
  protected offerRedo(go: () => void): void { this.hud.redo(() => { if (!this.busy) go(); }, M.redo); }
  protected point(at: Point, dx: number, dy: number): void { this.arrow.setPosition(at.x, at.y).setAngle(dx ? (dx > 0 ? 0 : 180) : dy > 0 ? 90 : -90).setVisible(true); }

  /** Geseran matahari dari tengah layar, supaya tidak menutupi benda penting. */
  protected sunShift(): number { return 0; }
  /** Tepi atas matahari di dunia; biasanya menempel di tepi atas layar. */
  protected sunTop(top: number): number { return top; }

  protected override frame(time: number, _dt: number): void {
    if (this.far.v) this.fit();
    this.hud.murmurAt(this.headOf('asep')); // gumaman Asep selalu di atas kepalanya, juga saat ia berjalan
    const v = this.near1.v, top = this.sunTop(this.cam.y - this.scale.height / this.zoomPx / 2), wide = this.scale.width / this.zoomPx;
    const wave = this.calm ? 0 : Math.sin(time / 900) * 0.02;
    // Pinggiran apinya punya gambar sendiri di tiap tahap supaya pikselnya tajam; di antaranya matahari membesar sambil turun.
    const step = Phaser.Math.Clamp(Math.ceil(v - 0.001), 1, 3), part = v - (step - 1), a = SUN[step - 1]!, b = SUN[step]!, sx = Math.round(this.cam.x + this.sunShift());
    const kx = part > 0.999 ? 1 : (a[0] + (b[0] - a[0]) * part) / b[0], ky = part > 0.999 ? 1 : (a[1] + (b[1] - a[1]) * part) / b[1];
    this.sun.setTexture(`api${step}`, this.calm ? 0 : Math.floor(time / 210) % 4).setPosition(sx, top).setScale(kx, ky);
    this.glare.setDepth(this.sun.depth - 0.5).setPosition(sx, top).setScale((b[0] * kx) / 100 + wave - 0.02, (b[1] * ky) / 64 + wave - 0.02);
    this.heat.setAlpha(Math.max(0, v - 0.6) * 0.3);
    // Asep berdiri di genangan keringatnya sendiri.
    this.sink = Math.round(this.sink);
    this.shadow.setVisible(!this.sink && this.asep.visible);
    this.puddle.setVisible(this.sink > 0 && this.asep.visible).setPosition(Math.round(this.pos.x), Math.round(this.pos.y)).setDepth(this.pos.y + 0.1).setFrame(this.calm ? 0 : Math.floor(time / 260) % 4);
    this.crest.setVisible(this.lost).setPosition(this.pos.x, this.pos.y - ASEP - 8 - (this.calm ? 0 : Math.round(Math.abs(Math.sin(time / 240)) * 3)));
    if (!this.calm) this.arrow.setAlpha(0.7 + 0.3 * Math.sin(time / 160));
    // Yang di luar layar tidak digambar; yang di dalam bernapas pelan.
    const hw = wide / 2 + 24, hh = this.scale.height / this.zoomPx / 2, tick = this.calm ? 0 : time / 640;
    this.bodies.forEach((b, i) => {
      const seen = Math.abs(b.x - this.cam.x) < hw && b.y > this.cam.y - hh - 4 && b.y < this.cam.y + hh + 52;
      b.s.visible = seen; if (b.puddle) b.puddle.visible = seen;
      if (seen && b.frame === FRONT && b.who < 12) b.s.setFrame(b.who * 7 + (Math.floor(tick + i * 0.37) % 2));
    });
  }
}
