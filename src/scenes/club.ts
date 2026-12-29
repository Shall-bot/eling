import type { Rasa } from '../content/wajah';
import Phaser from 'phaser';
import { dimMusic, playMusic, sfx } from '../core/audio';
import { record, save } from '../core/store';
import { FAINT, World, type Npc } from '../game/world';
import { cover, pain } from '../ui/gt';
import { BAR, DRINK, FALL, FRIEND, INTRO, MANNERS, STOPPED, T, type Manner, type Who } from '../content/club';

const W = 720, H = 420;
type Box = readonly [x: number, y: number, w: number, h: number];
const SOLID: Box[] = [
  [0, 0, W, 64], [56, 60, 184, 58], ...[69, 99, 129, 159, 189].map((x): Box => [x, 130, 19, 18]), [300, 60, 120, 29],
  [473, 60, 98, 29], [593, 60, 98, 29], [113, 274, 29, 26], [563, 274, 29, 26], ...[68, 158, 518, 608].map((x): Box => [x, 272, 20, 27]),
  [0, 388, 46, 32], [674, 388, 46, 32],
];
/** Tempat Asep minum: di ujung kanan meja bar, menghadap gelasnya. */
const SEAT = { x: 252, y: 113 }, GLASS = { x: 234, y: 101 };
/** Bingkai lembar `minum` (tools/minum_asep.py) dan lamanya: memegang, mengangkat, meneguk sampai habis, lalu menurunkan gelas kosong. */
const REACH = 0, GULPS: [frame: number, ms: number][] = [[1, 300], [2, 150], [3, 300], [4, 260], [3, 120], [4, 300], [5, 520], [6, 420]];
type Stage = 'friend' | 'bar' | 'back' | 'done';

export class ClubScene extends World {
  private glow: Phaser.GameObjects.Rectangle[] = [];
  private stage: Stage = 'friend';
  private sick = 0;
  private strolled = 0;
  /** Waktu detak terakhir, dalam milidetik. */
  private beat = 0;
  private fallen = false;
  private glasses: Phaser.GameObjects.Image[] = [];

  constructor() { super('club', W, H); }

  protected build(): void {
    this.add.image(0, 0, 'klub').setOrigin(0).setDepth(-10);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) {
      this.glow.push(this.add.rectangle(271 + x * 30, 91 + y * 30, 28, 28, 0xffffff, 0).setOrigin(0).setBlendMode(Phaser.BlendModes.ADD).setDepth(-9));
    }
    for (const who of ['dj', 'bartender', 'teman', 'tamu1', 'tamu2', 'tamu3', 'tamu4', 'tamu5', 'tamu6']) {
      this.anims.create({ key: `${who}-goyang`, frames: this.anims.generateFrameNumbers(who, { frames: [0, 1] }), frameRate: 2, repeat: -1 });
    }
    // [nama, x, y, jarak bicara, baris kaki yang tertutup perabot, tempo goyang]
    const cast: [string, number, number, number, number, number][] = [
      ['dj', 360, 66, 0, 11, 2.4], ['bartender', 222, 101, 74, 14, 1.2], ['teman', 402, 148, 34, 0, 2.4],
      ['tamu1', 300, 132, 32, 0, 2.4], ['tamu2', 336, 178, 0, 0, 2.4], ['tamu4', 434, 196, 0, 0, 2.4],
      ['tamu3', 143, 262, 32, 0, 1], ['tamu5', 548, 122, 32, 0, 1], ['tamu6', 590, 262, 32, 0, 1],
    ];
    this.npcs = cast.map(([who, x, y, reach, cut, rate], i) => {
      if (!cut) this.add.ellipse(x, y - 1, 26, 7, 0x0a0820, 0.55).setDepth(-5);
      const sprite = this.add.sprite(x, y, who, 0).setOrigin(0.5, 1).setDepth(y);
      if (cut) sprite.setCrop(0, 0, 40, 50 - cut);
      sprite.play({ key: `${who}-goyang`, frameRate: this.calm ? 1 : rate, startFrame: i % 2 });
      return { who, x, y, sprite, reach, side: who === 'bartender' ? 1.4 : 1 };
    });
  }

  protected override air: Rasa = 'senang';

  protected reset(): void {
    this.air = 'senang'; this.npcs.forEach((n) => n.sprite.setData('rasa', n.who === 'bartender' ? '' : undefined));
    this.glasses.forEach((g) => g.destroy()); this.glasses = [];
    Object.assign(this, { stage: 'friend', sick: 0, strolled: 0, beat: 0, fallen: false });
    this.pos = { x: 360, y: 440 };
  }

  protected override readonly charted = '#7d6be0';

  protected override goalNpc(): Npc | null {
    const who = { friend: 'teman', bar: 'bartender', back: 'teman', done: '' }[this.stage];
    return this.npcs.find((n) => n.who === who) ?? null;
  }

  protected async story(): Promise<void> {
    playMusic('club');
    await this.step(cover(false));
    await this.step(this.walkTo(360, 330));
    this.pose(10);
    await this.step(this.say(INTRO, (s) => this.pose(s === INTRO[0] ? 10 : 0)));
    this.hud.mission(T.goFriend);
    this.busy = false;
    this.teachMove();
  }

  protected override async meet(n: Npc): Promise<void> {
    const run = this.alive, who = n.who as Who;
    this.stand();
    if (who === 'teman' && this.stage === 'friend') {
      await this.step(this.say(FRIEND.slice(0, 1)));
      await this.step(this.manner(MANNERS.teman!));
      await this.say(FRIEND.slice(1));
      if (run !== this.alive) return;
      this.stage = 'bar'; this.hud.mission(T.goBar);
    } else if (who === 'bartender' && this.stage === 'bar') {
      await this.guide(SEAT.x, SEAT.y);
      this.stand();
      await this.step(this.say(BAR));
      await this.step(this.manner(MANNERS.bartender!));
      this.focus = null;
      await this.drink();
      this.feel('sakit'); this.pose(0); dimMusic(0.4); this.ill(0.25);
      await this.step(this.say(DRINK));
      this.wear('teman', 'cemas'); this.wear('bartender', 'cemas');
      this.stage = 'back'; this.strolled = 0; this.hud.mission(T.goBack);
    } else if (who === 'teman') {
      if (this.stage === 'back') return this.collapse();
      await this.say([FRIEND[2]!]);
    } else if (who === 'bartender') await this.say(this.stage === 'back' ? [this.reply(MANNERS.bartender!)] : [BAR[0]!]);
    else if (MANNERS[who]) await this.manner(MANNERS[who]);
    if (run === this.alive) this.busy = false;
  }

  /** Tiga gelas, makin lama makin cepat. Gelas kosongnya digeser dan berjejer di meja. */
  private async drink(): Promise<void> {
    const slide = (g: Phaser.GameObjects.Image, x: number, y: number, duration: number) => this.tweens.add({ targets: g, x, y, duration: this.calm ? 1 : duration, ease: 'Sine.out' });
    for (const speed of [1, 0.7, 0.5]) {
      this.glasses.forEach((g) => slide(g, g.x - 11, g.y, 260));
      const glass = this.add.image(214, 96, 'gelas', 0).setOrigin(0.5, 1).setDepth(103);
      this.glasses.push(glass);
      slide(glass, GLASS.x, GLASS.y, 380);
      await this.rest(380 + 420 * speed);
      const act = (frame: number) => this.asep.setFlipX(true).stop().setTexture('minum', frame).setOrigin(0.5, 1);
      act(REACH);
      await this.rest(170);
      glass.setVisible(false);
      for (const [frame, ms] of GULPS) { act(frame); await this.rest(ms * speed); }
      glass.setFrame(1).setVisible(true); act(REACH);
      await this.rest(170);
      this.asep.setTexture(this.skin, 0).setOrigin(0.5, 1); this.stand();
      await this.rest(380 * speed);
    }
  }

  private reply(m: Manner) { return save.deeds[m.id] === 'bad' ? m.afterBad : m.afterGood; }

  /** Pilihan sikap hanya sekali; setelah itu orangnya mengulang tanggapannya. */
  private async manner(m: Manner): Promise<void> {
    if (!save.deeds[m.id]) record(m.id, (await this.ask(m.ask, [m.good, m.bad], ['baik', 'tengil'], true)) === 0 ? 'good' : 'bad');
    const who = (Object.keys(MANNERS) as (keyof typeof MANNERS)[]).find((k) => MANNERS[k] === m);
    if (who) this.wear(who, save.deeds[m.id] === 'bad' ? 'marah' : 'senang');
    await this.say([this.reply(m)]);
  }

  private ill(v: number): void { this.sick = v; this.pace = 1 - v * 0.55; }

  private collapse(): void { if (this.stage !== 'done') this.run(this.fall()); }

  private async fall(): Promise<void> {
    this.focus = null;
    this.stage = 'done'; this.busy = true; this.halt(); this.hud.mission(null); this.hud.prompt(null);
    this.feel('sakit'); this.pose(0); this.ill(1); dimMusic(0.15);
    await this.rest(1500);
    // Jatuh: sprite yang sama direbahkan. Jantungnya berhenti di detik yang sama, dan bunyi datarnya baru terdengar di sini.
    this.fallen = true;
    this.air = 'takut'; this.npcs.forEach((n) => n.sprite.setData('rasa', undefined));
    playMusic('tiit', false);
    this.asep.setFrame(FAINT).setOrigin(0.5, 0.5).setAngle(90);
    this.shadow.setVisible(false);
    // Dari sini ceritanya jalan sendiri sampai alam kubur, tanpa menunggu klik.
    await this.rest(900);
    await this.step(this.say(FALL, undefined, 1500));
    playMusic(null);
    await this.step(cover(true));
    await this.step(this.say(STOPPED, undefined, 1900));
    await this.rest(400);
    await this.quit('next');
  }

  private walkTo(x: number, y: number): Promise<void> {
    this.stride(0, -1);
    return new Promise((done) => this.tweens.add({ targets: this.pos, x, y, duration: 1500, onComplete: () => { this.stand(); done(); } }));
  }

  /** Di peta kecil benda tampak sebesar aslinya, tanpa jarak badan Asep. */
  protected override drawn(x: number, y: number): boolean { return this.blocked(x, y, 0); }
  protected blocked(x: number, y: number, fat = 8): boolean {
    const hit = (bx: number, by: number, bw: number, bh: number) => x + fat > bx && x - fat < bx + bw && y > by && y - fat * 0.75 < by + bh;
    if (x < 9 || x > W - 9 || y > H - 4) return true;
    return SOLID.some((b) => hit(...b)) || fat > 0 && this.npcs.some((n) => hit(n.x - 9, n.y - 7, 18, 8));
  }

  protected override walked(dist: number): void {
    if (this.stage !== 'back') return;
    this.strolled += dist;
    this.ill(Math.min(0.9, 0.25 + this.strolled / 260));
    if (this.strolled > 230) this.collapse();
  }

  protected override frame(time: number): void {
    const beat = Math.floor(time / 480);
    this.glow.forEach((g, i) => g.setAlpha(!this.calm && (i * 7 + beat * 5) % 6 === 0 ? 0.28 * (1 - ((time % 480) / 480) * 0.7) : 0));
    // Detak dan denyut merahnya satu hitungan: tiap 0,95 detik di awal, sampai 0,4 detik menjelang roboh.
    if (this.sick && !this.fallen && time - this.beat >= 1130 - this.sick * 730) { this.beat = time; sfx('detak'); }
    pain.style.opacity = String(this.sick * (this.calm || this.fallen ? 0.8 : 0.68 + 0.32 * Math.exp((this.beat - time) / 170)));
  }
}
