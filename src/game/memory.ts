import Phaser from 'phaser';
import { playMusic } from '../core/audio';
import { record, save, type Deed, type Puzzle } from '../core/store';
import type { Who } from '../content/club';
import { GO_ALONG, type Tale } from '../content/kenangan';
import { cover, el, gloom, tone } from '../ui/gt';
import type { Mark } from './minimap';
import type { Point } from './path';
import { World, type Npc } from './world';

export const MAP_W = 720, MAP_H = 420;
/** Warna peta kecil: pasir kampung, tanah basah, ubin kantor, dan lantai kayu. */
const TONE: Record<string, string> = { 'k-kampung': '#e2bd72', 'k-hujan': '#8f9a86', 'k-kantor': '#b37a55', 'k-rumah': '#c99150' };
/** Bagian bersama keempat kenangan: sikap awal, ajakan teman yang selalu bisa diterima, keadaan yang memburuk, dan catatan amalnya. */
export abstract class Memory extends World {
  /** Lama bermain bebas, dalam detik; percakapan dan jeda tidak dihitung. */
  protected age = 0;
  /** Setelah ini ceritanya lanjut sendiri dan dihitung "sudah berusaha". */
  protected limit = 170;
  /** Jenis puzzlenya; pengenalannya cukup sekali untuk semua kenangan yang sejenis. */
  protected readonly kind: Puzzle = 'kumpul';
  private muttered = 0;
  private speaker: Who;
  private haze: HTMLElement | null = null;
  readonly deed: string;
  protected override readonly charted: string;

  constructor(id: string, private readonly art: string, private readonly tune: 'menu' | 'hujan' | 'lapang', protected readonly host: Who, protected readonly tale: Tale) {
    super(id, MAP_W, MAP_H);
    this.charted = TONE[art]!;
    this.deed = `kenangan-${id}`; this.speaker = host;
  }

  protected build(): void {
    this.cameras.main.setBackgroundColor('#0e0a10');
    this.add.image(0, 0, this.art).setOrigin(0).setDepth(-20);
  }

  /** `cut` = baris kaki yang tertutup perabot. */
  protected person(who: string, x: number, y: number, reach: number, extra: Partial<Npc> & { cut?: number } = {}): Npc {
    const { cut = 0, ...rest } = extra;
    const sprite = this.add.sprite(x, y, who, 0).setOrigin(0.5, 1);
    if (cut) sprite.setCrop(0, 0, 40, 50 - cut);
    else sprite.setData('shadow', this.add.ellipse(x, y - 1, 26, 7, 0x0a0820, 0.4).setDepth(-5));
    const n: Npc = { who, x, y, sprite, reach, ...rest };
    this.npcs.push(n);
    // Teman mengajak pergi: balon ungu di atasnya, dan tombolnya berbunyi "Ikut pergi".
    if (who === 'teman') { n.verb = GO_ALONG; this.lure = { npc: n, sign: this.add.image(x, y, 'ajakan').setOrigin(0.5, 1).setDepth(9998).setVisible(false) }; }
    return n;
  }

  /** Orang yang ditolong selalu terlihat di peta, juga saat pemain masih mencari barangnya. */
  protected override marks(): Mark[] { const f = this.find('teman'); return [{ x: f.x, y: f.y, tint: '#f191f7' }, this.goalNpc() ?? this.find(this.host)]; }

  protected find(who: string): Npc { return this.npcs.find((n) => n.who === who)!; }

  protected reset(): void {
    this.tweens.killAll();
    this.age = this.muttered = 0;
    this.wear(this.host, this.host === 'bos' ? 'marah' : 'cemas');
    if (!this.haze) this.hud.layer.prepend(this.haze = el('div', 'kenang ada'));
    this.hud.redo(null); this.hud.murmur(null);
  }

  /** 0 = baru mulai, 1 = sudah terlambat. */
  protected get worse(): number { return Math.min(1, this.age / this.limit); }

  protected async story(): Promise<void> {
    playMusic(this.tune);
    const { open, ask, kind, rude, afterKind, afterRude, mission } = this.tale, manner = `${this.deed}-sikap`;
    this.stand();
    this.focus = this.find(this.host);
    await this.step(cover(false));
    await this.step(this.say(open));
    if (!save.deeds[manner]) record(manner, (await this.step(this.ask(ask, [kind, rude], ['baik', 'tengil'], true))) === 0 ? 'good' : 'bad');
    await this.step(this.say([save.deeds[manner] === 'bad' ? afterRude : afterKind]));
    this.focus = null;
    await this.firstTime(this.kind, () => this.explain(this.things()));
    this.hud.mission(mission);
    this.busy = false;
  }

  /** Yang ditunjuk kamera sebelum bermain: bendanya, lalu tujuannya. */
  protected abstract things(): (readonly [Point, number])[];

  /** Teman mengajak pergi; pergi berarti meninggalkan orangnya. Tidak ada peringatan. */
  protected async tempt(): Promise<void> {
    if (await this.step(this.ask(this.tale.tempt, [this.tale.stay, this.tale.leave], ['baik', 'tengil'], true)) === 0) { await this.step(this.say([this.tale.stayed])); this.busy = false; return; }
    await this.end('bad');
  }

  protected async end(deed: Deed, before?: () => Promise<void>): Promise<void> {
    this.busy = true; this.halt(); this.stand();
    record(this.deed, deed);
    if (deed !== 'bad') this.wear(this.host, this.host === 'bos' ? '' : 'senang');
    if (deed !== 'bad') this.focus = this.find(this.host);
    this.hud.mission(null); this.hud.redo(null);
    await before?.();
    await this.step(this.say(this.tale[deed]));
    await this.rest(400);
    tone(true);
    await this.quit('next');
  }

  protected late(): Promise<void> { return this.end('tried'); }

  protected murmur(text: Tale['stay'], who = this.host): void { this.speaker = who; this.hud.murmur(text); }

  protected override frame(time: number, dt: number): void {
    if (this.busy) this.hud.murmur(null);
    else {
      this.age += dt;
      const { mutter } = this.tale;
      if (this.muttered < mutter.length && this.worse > (this.muttered + 1) / (mutter.length + 1)) this.murmur(mutter[this.muttered++]!);
      if (this.age > this.limit) this.run(this.late());
    }
    this.hud.murmurAt(this.headOf(this.speaker));
    for (const [i, n] of this.npcs.entries()) {
      if (!n.sprite.texture.has('1')) continue;
      // Yang berjalan menghadap ke arah jalannya (lembar jalan-*, tools/jalan_npc.py); begitu berhenti kembali menghadap depan.
      const was = n.sprite.getData('was') as Point | undefined, dx = was ? n.x - was.x : 0, dy = was ? n.y - was.y : 0, moving = Math.hypot(dx, dy) > 0.001, side = Math.abs(dx) > Math.abs(dy) * 0.9, walk = `jalan-${n.who}`;
      n.sprite.setData('was', { x: n.x, y: n.y }).setPosition(Math.round(n.x), Math.round(n.y)).setDepth(n.y);
      if (moving && (side || dy < 0) && this.textures.exists(walk)) n.sprite.setTexture(walk, side ? Math.floor(time / 70) % 8 : 8 + Math.floor(time / 130) % 4).setFlipX(side && dx < 0);
      else {
        if (n.sprite.texture.key === walk) n.sprite.setTexture(n.who).setFlipX(false);
        n.sprite.setFrame(this.calm && !moving ? 0 : Math.floor(time / (moving ? 140 : 620) + i * 0.5) % 2);
      }
      (n.sprite.getData('shadow') as Phaser.GameObjects.Ellipse | undefined)?.setPosition(n.x, n.y - 1).setAlpha(n.sprite.alpha * 0.4);
    }
    const p = this.toScreen(this.pos.x, this.pos.y - 18);
    gloom.style.setProperty('--gx', `${Math.round(p.x)}px`); gloom.style.setProperty('--gy', `${Math.round(p.y)}px`);
  }
}
