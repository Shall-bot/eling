import type Phaser from 'phaser';
import { playMusic, sfx } from '../core/audio';
import { save } from '../core/store';
import { AWAKE, CHANGE, LATER, MUM, STILL, WAKE, WEEK, hurt } from '../content/shirath';
import { FAINT, World } from '../game/world';
import { cover, tone } from '../ui/gt';

/** Bantal; gambar rumahsakit.png (tools/aset_kamar_oen.py) melebihi dunianya di semua sisi supaya layar selalu penuh. */
const PILLOW = { x: 380, y: 160 };
/** Suster dari dekat pintu, Ibu dari dekat lemari; `to` = di sisi ranjang. */
const VISIT = [{ who: 'suster', x: 200, y: 268, to: { x: 310, y: 291 } }, { who: 'ibu', x: 572, y: 316, to: { x: 450, y: 291 } }] as const;
/** Laju jalan mereka; Ibu lebih tergesa. */
const HASTE = { suster: 66, ibu: 88 } as const;

/** Asep bangun setelah koma tujuh hari, apa pun hasilnya di jembatan. */
export class HospitalScene extends World {
  private inBed!: Phaser.GameObjects.Sprite;
  private beep = Infinity;
  constructor() { super('sakit', 760, 420); }

  protected build(): void {
    this.cameras.main.setBackgroundColor('#3e2a26');
    this.add.image(-140, -60, 'rumahsakit').setOrigin(0).setDepth(-20);
    this.inBed = this.add.sprite(PILLOW.x - 20, PILLOW.y, 'asep', FAINT).setOrigin(0).setCrop(0, 0, 40, 29).setDepth(1);
    for (const [who, x, y] of VISIT.map((v) => [v.who, v.x, v.y] as const)) this.npcs.push({ who, x, y, sprite: this.add.sprite(x, y, who, 0).setOrigin(0.5, 1).setDepth(y), reach: 0 });
  }
  protected blocked(x: number, y: number): boolean { return x < 130 || x > 628 || y < 200 || y > 336 || (x > 326 && x < 434 && y < 286); }

  protected reset(): void {
    this.tweens.killAll();
    this.pos = { x: PILLOW.x, y: PILLOW.y + 48 };
    this.asep.setVisible(false); this.shadow.setVisible(false);
    this.inBed.setVisible(true).setFrame(FAINT);
    VISIT.forEach((v, i) => { const n = this.npcs[i]!; n.x = v.x; n.y = v.y; n.sprite.setVisible(true).setTexture(v.who, 0).setFlipX(false).setPosition(v.x, v.y).setDepth(v.y); });
    this.watch = { x: 380, y: 202 };
    this.beep = Infinity;
    this.wear('ibu', 'cemas'); this.wear('suster', 'senang');
  }

  protected async story(): Promise<void> {
    const fell = save.mizan === 'bad';
    this.hud.layer.hidden = true;
    this.beep = 0;
    await this.rest(1800);
    await this.step(this.say(WEEK));
    await this.step(cover(false));
    tone(false); playMusic('pulang');
    await this.rest(1200);
    this.inBed.setFrame(14); await this.rest(260); this.inBed.setFrame(FAINT); await this.rest(420); this.inBed.setFrame(14);
    await this.rest(500);
    await this.step(this.say(AWAKE));
    await this.step(Promise.all(VISIT.map((_, i) => this.come(i))));
    await this.rest(350);
    await this.step(this.say([...WAKE, STILL[fell ? 'fell' : 'arrived']], (q) => { if (q.who === 'asep') this.inBed.setFrame(14); }));
    this.beep = Infinity; this.inBed.setFrame(0);
    await this.step(this.say(MUM));
    await this.rest(500);
    // Beberapa hari kemudian: sudah berdiri di samping Ibu.
    await this.step(cover(true));
    this.inBed.setVisible(false); this.npcs[0]!.sprite.setVisible(false);
    this.pos = { x: 480, y: 309 }; this.npcs[1]!.x = 532; this.npcs[1]!.y = 309; this.npcs[1]!.sprite.setTexture('ibu', 0).setFlipX(false).setPosition(532, 309).setDepth(309);
    this.asep.setVisible(true); this.shadow.setVisible(true); this.stand(); this.watch = { x: 400, y: 202 };
    this.wear('ibu', 'senang');
    await this.step(this.say(LATER));
    await this.step(cover(false));
    await this.rest(400);
    await this.step(this.say([...(hurt(save.deeds) ? CHANGE.sorry : CHANGE.home), ...CHANGE.last], (q) => { if (q === CHANGE.last[1]) { this.feel('senang'); this.stand(); } }));
    await this.rest(600);
    await this.quit('next');
  }
  /** Berjalan ke sisi ranjang, lalu berdiri menghadap Asep. */
  private come(i: number): Promise<void> {
    const { who, to } = VISIT[i]!, n = this.npcs[i]!, art = `${who}-samping`, far = Math.hypot(to.x - n.x, to.y - n.y);
    n.sprite.setTexture(art, 0).setFlipX(to.x < n.x);
    return new Promise((done) => {
      this.tweens.add({
        targets: n, x: to.x, y: to.y, duration: (far / HASTE[who]) * 1000,
        onUpdate: (tween) => n.sprite.setFrame([1, 0, 2, 0][Math.floor(tween.totalElapsed / (who === 'ibu' ? 120 : 150)) % 4]!).setPosition(Math.round(n.x), Math.round(n.y)).setDepth(n.y),
        onComplete: () => { n.sprite.setFrame(0).setPosition(to.x, to.y).setDepth(to.y); done(); },
      });
    });
  }

  /** Musiknya diteruskan ke layar pelajaran. */
  protected override readonly carry = true;

  protected override frame(time: number): void {
    if (this.beep === Infinity) return;
    if (time > this.beep) { sfx('bip'); this.beep = time + 1150; }
  }
}
