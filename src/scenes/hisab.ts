import { plain } from '../game/faces';
import type Phaser from 'phaser';
import { musicAt, playMusic, sfx } from '../core/audio';
import { deedsForm, persist, save } from '../core/store';
import { BEFORE, CLAIMS, INTRO, LIGHTS, MISSION, OPEN, PAGES, REACT, RECEIVE, SETTLE, UNEASY, leaves, type Answer, type Claim, type Light, type Page } from '../content/hisab';
import { t } from '../core/i18n';
import type { Say, Who } from '../content/club';
import type { Point } from '../game/path';
import { Leaf } from '../game/lembar';
import { World, type Npc } from '../game/world';
import { cover, gloom, realmIntro } from '../ui/gt';

type Box = readonly [number, number, number, number];

/** Detik mulai dan lamanya orang berbisik di dalam musik (sama dengan tools/suara_hisab.py), dan lama efek bisikannya. */
const MURMURS = [[40, 4.2]] as const, WHISPER = 3600;
type Glance = 'front' | 'right' | 'left' | 'back';

/** Bagian bersama ruang Hisab: gelap yang berkedip, bisikan, dan mulut yang terkunci. */
abstract class Ruang extends World {
  protected override readonly skin = 'asep-putih';
  protected override readonly carry = true;
  protected override readonly charted: string | null = '#4a6890';
  protected walls: Box[] = [];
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
    this.add.image(0, 0, this.scene.key).setOrigin(0).setDepth(-20);
    this.seal = this.add.rectangle(0, 0, 13, 4, 0xf4e2ae).setStrokeStyle(1, 0x6b4a24).setVisible(false);
    this.turned = this.add.sprite(0, 0, 'menoleh').setOrigin(0.5, 1).setVisible(false);
    this.lay();
  }
  protected abstract lay(): void;

  protected reset(): void {
    this.tweens.killAll();
    this.flicker = 0; this.dark = this.darkNow = 0.5;
    this.seal.setVisible(false); this.turned.setVisible(false); this.asep.setVisible(true);
    this.whispered = -WHISPER; this.glance = 'front';
    this.hud.murmur(null);
  }

  protected blocked(x: number, y: number): boolean {
    return x < 14 || x > this.W - 14 || y < 108 || y > this.H - 8 || this.walls.some(([a, b, c, d]) => x > a - 9 && x < c + 9 && y > b - 2 && y < d + 6);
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
    this.seal.setPosition(Math.round(this.pos.x), Math.round(this.pos.y) - 24).setDepth(this.pos.y + 1);
    this.flicker = Math.max(0, this.flicker - dt / 1.6);
    this.darkNow += (this.dark - this.darkNow) * (1 - Math.exp(-dt * 4));
    const blink = this.calm || !this.flicker ? 0 : (Math.sin(time / 37) * Math.sin(time / 91) > 0 ? 0.42 : 0) * this.flicker;
    gloom.style.opacity = Math.min(1, this.darkNow + blink + (this.calm ? 0 : Math.sin(time / 700) * 0.03)).toFixed(2);
    const p = this.toScreen(this.pos.x, this.pos.y - 18);
    gloom.style.setProperty('--gx', `${Math.round(p.x)}px`); gloom.style.setProperty('--gy', `${Math.round(p.y)}px`);
  }
}

/** Kitab dari dekat: letaknya di ruangan, tepat di atas Asep yang berdiri di depan mimbar. */
const BOOK = { x: 150, y: 152, w: 420, h: 174 }, SPINE = BOOK.x + BOOK.w / 2, STAND = { x: SPINE, y: 394 };
/** Gambar kejadian di lembar kanan. */
const PICTURE = { x: SPINE + 9, y: BOOK.y + 24, w: 180, h: 126 };
const INK = 8;
/** Halaman kiri dan kanan di dalam kitab-besar.png, dan kerapatan salinan halaman kiri yang ikut terbawa saat dibalik. */
const PAGE = { w: 199, h: 154, left: 11, right: 210, top: 9 }, RES = 3, PLAIN = 0xffffff, DARK = 0xb9a7b4;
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
  constructor() { super('hisab1', 720, 540); }

  protected lay(): void {
    const { x } = STAND, y = 366;
    this.add.ellipse(x, y - 1, 124, 18, 0x050a16, 0.5).setDepth(-6);
    this.walls.push([x - 50, y - 30, x + 50, y - 2]);
    this.npcs.push({ who: 'kitab', x, y, sprite: this.add.sprite(x, y, 'mimbar', 0).setOrigin(0.5, 1).setDepth(y), reach: 58, side: 0.6, tall: 82, verb: OPEN });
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
    this.pos = { x: STAND.x, y: 512 };
    this.spread.forEach((p) => p.setVisible(false)); this.leaves.forEach((q) => q.show(false)); this.witness.setVisible(false);
    const n = this.npcs[0]!; n.sprite.setFrame(0); n.reach = 58;
  }

  protected override goalNpc(): Npc | null { return this.npcs[0]!; }

  protected async story(): Promise<void> {
    this.hud.layer.hidden = true;
    playMusic('hisab');
    await this.step(realmIntro(4, true));
    this.hud.layer.hidden = false;
    this.stand();
    await this.step(this.say(INTRO));
    this.hud.mission(MISSION);
    this.busy = false;
  }

  /** Buka kitabnya, lalu balik lembar demi lembar sampai habis. */
  protected override async meet(n: Npc): Promise<void> {
    this.hud.mission(null); n.reach = 0;
    this.focus = null;
    await this.guide(STAND.x, STAND.y);
    this.hud.map.hidden = true;
    this.watch = { x: STAND.x, y: 319 };
    n.sprite.setFrame(1);
    await this.step(this.say(BEFORE));
    this.dark = 0.2;
    this.book.setVisible(true).setAlpha(0).setY(BOOK.y + 30);
    this.tweens.add({ targets: this.book, alpha: 1, y: BOOK.y, duration: 420, ease: 'Sine.out' });
    await this.rest(620);
    for (const [i, who] of leaves(save.deeds).entries()) {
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
    if (this.card && this.telling) this.card.host.setFrame(this.calm ? 0 : Math.floor(time / 480) % 2);
  }
}

/** Setelah semua halaman terbaca: yang dizalimi datang menagih, lalu Asep menerima kitabnya. */
export class Hisab2 extends Ruang {
  protected override readonly charted = null; // tidak ada yang perlu dicari di ruang ini
  private motes: { s: Phaser.GameObjects.Image; good: boolean; free: boolean }[] = [];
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
    this.motes.forEach((m) => m.s.destroy());
    const count = (ok: boolean) => leaves(save.deeds).filter((k) => (save.deeds[PAGES[k]!.deed] !== 'bad') === ok).length; // satu bulatan tiap lembar kitab, sama dengan di Mizan
    this.motes = [...Array<boolean>(count(true)).fill(true), ...Array<boolean>(count(false)).fill(false)].map((good) => ({ good, free: false, s: this.add.image(this.pos.x, this.pos.y - 24, 'pijar', good ? 0 : 1).setDepth(9050) }));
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
      const left = this.motes.filter((q) => q.good && !q.free), m = left.length > (save.deeds['kenangan-ibu'] === 'bad' ? 0 : 1) ? left[0] : undefined; // kebaikan untuk Ibu tidak pernah diambil
      await (m ? this.taken(m) : this.burdened());
    }
    await this.depart();
  }

  /** Satu cahaya ditarik keluar dari dada Asep dan menyatu dengan orang yang menagihnya. */
  private async taken(m: { s: Phaser.GameObjects.Image; free: boolean }): Promise<void> {
    save.lost++; m.free = true;
    const from = { x: this.pos.x, y: this.pos.y - 20 }, to = { x: this.guest.x, y: this.guest.y - 22 };
    this.dark = 0.82;
    await this.fly(m.s, from.x, from.y, 420);
    m.s.setDepth(9200);
    this.feel('sakit'); this.pose(0);
    // Tertahan di dada, seperti tidak mau lepas.
    this.tweens.add({ targets: m.s, scale: 2.4, duration: 900, ease: 'Sine.inOut' });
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
    this.motes.push({ s: blots[0]!, good: false, free: false });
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
      const q = this.add.image(s.x, s.y, 'pijar', frame).setDepth(9190).setScale(s.scale * 0.6).setAlpha(0.75);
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
    this.glow.setVisible(false); sfx('nyala');
    for (const m of this.motes) if (m.s.visible) { m.free = true; void this.fly(m.s, 300, 60, 1500).catch(() => {}); await this.rest(130); }
    this.watch = { x: 300, y: 200 };
    await this.rest(1700);
    await this.quit('next');
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    const ring = this.motes.filter((m) => !m.free);
    ring.forEach((m, i) => {
      const a = (i / ring.length) * Math.PI * 2 + (this.calm ? 0 : time / 2600), tx = this.pos.x + Math.cos(a) * 34, ty = this.pos.y - 22 + Math.sin(a) * 15;
      m.s.setPosition(Math.round(tx), Math.round(ty)).setDepth(this.pos.y + (Math.sin(a) > 0 ? 1 : -1));
    });
    this.glow.setPosition(this.book.x, this.book.y).setDepth(this.pos.y - 2);
    const g = this.guest, was = (g.sprite.getData('was') as number | undefined) ?? g.y, dy = g.y - was, step = Math.floor(time / 150) % 4;
    g.sprite.setData('was', g.y).setPosition(Math.round(g.x), Math.round(g.y) - (dy && step % 2 ? 1 : 0)).setDepth(g.y);
    g.sprite.setFrame(dy < -0.01 ? [3, 2, 4, 2][step]! : dy > 0.01 ? step % 2 : this.calm ? 0 : Math.floor(time / 700) % 2);
  }
}
