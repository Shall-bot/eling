import Phaser from 'phaser';
import { sfx } from '../core/audio';
import type { L } from '../core/i18n';
import { BOOKS, BOSS, CHILD, HOUSE, MOTHER, NEIGHBOUR } from '../content/kenangan';
import type { Say } from '../content/club';
import { CANAL, LANE } from '../content/teka';
import { Memory } from '../game/memory';
import { Pushing } from '../game/pushing';
import type { Npc } from '../game/world';
import { sortReceipts } from '../ui/nota';
import { gloom } from '../ui/gt';

/** Tetangga tua: barang di jalan didorong supaya ia bisa sampai ke musala sebelum Magrib. */
export class NeighbourScene extends Pushing {
  protected readonly layout = LANE;
  protected readonly tint = 0xffffff;
  private dusk!: Phaser.GameObjects.Rectangle;
  constructor() { super('tetangga', 'k-kampung', 'menu', 'kakek', NEIGHBOUR); }

  protected override build(): void {
    super.build();
    this.person('kakek', 135, 236, 34); this.person('teman', 52, 284, 34);
    this.dusk = this.add.rectangle(0, 0, this.W, this.H, 0xe0642a).setOrigin(0).setDepth(9500).setBlendMode(Phaser.BlendModes.MULTIPLY).setAlpha(0);
  }

  protected things() { return [this.crate(), [{ x: 474, y: 172 }, 72] as const]; }

  protected override reset(): void {
    super.reset();
    const k = this.find('kakek'); Object.assign(k, { x: 135, y: 236 }); k.sprite.setAlpha(1);
  }

  protected async across(): Promise<void> {
    const k = this.find('kakek');
    this.watch = k;
    await this.lead(k, { x: 474, y: 172 }, 62);
  }

  protected override frame(time: number, dt: number): void { super.frame(time, dt); this.dusk.setAlpha(Math.round(this.worse * 20) / 20 * 0.6); }
}

/** Anak jalanan: peti dijatuhkan ke selokan yang meluap supaya ia bisa menyeberang ke tempat berteduh. */
export class ChildScene extends Pushing {
  protected readonly layout = CANAL;
  protected readonly tint = 0x8b9cb8;
  private rain: Phaser.GameObjects.Rectangle[] = [];
  private splash: Phaser.GameObjects.Ellipse[] = [];
  constructor() { super('anak', 'k-hujan', 'hujan', 'anak', CHILD); }

  protected override build(): void {
    super.build();
    this.person('anak', 135, 236, 34); this.person('teman', 52, 284, 34);
    this.rain = Array.from({ length: 170 }, () => this.add.rectangle(0, 0, 1, 7, 0xcfe2f2, 0.5).setAngle(10).setDepth(9600));
    this.splash = Array.from({ length: 46 }, () => this.add.ellipse(0, 0, 5, 2).setStrokeStyle(1, 0xcfe2f2, 0.6).setDepth(-6));
  }

  /** Peti, selokan yang harus ditutup, lalu rumah di seberangnya. */
  protected things() { return [this.crate(), [{ x: 360, y: 236 }, 10] as const, [{ x: 540, y: 166 }, 72] as const]; }

  protected override reset(): void { super.reset(); Object.assign(this.find('anak'), { x: 135, y: 236 }); }

  protected async across(): Promise<void> {
    const a = this.find('anak');
    this.watch = a;
    await this.lead(a, { x: 540, y: 166 }, 74);
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    // Hujan jatuh di sekitar kamera dan makin rapat seiring waktu.
    const w = this.scale.width / this.zoomPx + 40, h = this.scale.height / this.zoomPx + 30, x0 = this.cam.x - w / 2, y0 = this.cam.y - h / 2, t = this.calm ? 0 : time / 1000, near = 0.42 + this.worse * 0.58;
    const wrap = (v: number, m: number) => ((v % m) + m) % m;
    this.rain.forEach((d, i) => {
      const y = wrap(i * 53.7 + t * (300 + (i % 5) * 30), h);
      d.setVisible(i < this.rain.length * near).setPosition(x0 + wrap(i * 97.3 - y * 0.18 - x0, w), y0 + y);
    });
    this.splash.forEach((s, i) => {
      const k = wrap(t * 1.7 + i * 0.37, 1), n = Math.floor(t * 1.7 + i * 0.37);
      s.setVisible(i < this.splash.length * near).setPosition(x0 + wrap(i * 71 + n * 137 - x0, w), 160 + wrap(i * 29 + n * 61, 144)).setScale(0.4 + k).setAlpha(1 - k);
    });
    gloom.style.opacity = (0.12 + this.worse * 0.45).toFixed(2);
  }
}

const PAPERS = [[330, 152], [628, 254], [424, 338], [84, 262], [250, 366]] as const;
/** Bos: nota yang tercecer dikumpulkan dan disusun, lalu Asep mengaku atau menutupi uang yang ia pakai. */
export class BossScene extends Memory {
  private papers: Phaser.GameObjects.Image[] = [];
  private got = 0;
  private sorted = false;
  constructor() { super('bos', 'k-kantor', 'menu', 'bos', BOSS); }

  protected override build(): void {
    super.build();
    this.person('bos', 513, 180, 46, { side: 0.8, cut: 12 }); this.person('teman', 672, 170, 34);
    this.papers = PAPERS.map(([x, y]) => this.add.image(x, y, 'kertas').setDepth(-4));
    this.npcs.push({ who: 'meja', x: 231, y: 243, reach: 0, side: 0.6, tall: 40, verb: BOOKS.desk, sprite: this.add.sprite(0, 0, 'kertas').setVisible(false) });
  }

  /** Dua contoh nota yang tercecer, lalu meja tempat menyusunnya. */
  protected things() { return [...[0, 1].map((i) => [{ x: PAPERS[i]![0], y: PAPERS[i]![1] }, 10] as const), [{ x: 231, y: 243 }, 30] as const]; }

  protected override reset(): void {
    super.reset();
    this.pos = { x: 500, y: 236 };
    this.got = 0; this.sorted = false;
    this.papers.forEach((p) => p.setVisible(true));
    this.find('meja').reach = 0;
  }

  /** Di peta kecil benda tampak sebesar aslinya, tanpa jarak badan Asep. */
  protected override drawn(x: number, y: number): boolean { return this.blocked(x, y, 0); }
  protected blocked(x: number, y: number, fat = 7): boolean {
    if (x < 10 || x > this.W - 10 || y < 104 || y > this.H - 4) return true;
    const hit = (bx: number, by: number, bw: number, bh: number) => x + fat > bx && x - fat < bx + bw && y > by && y - fat * 0.7 < by + bh;
    return hit(452, 172, 122, 26) || hit(170, 218, 122, 26) || hit(40, 104, 72, 38) || hit(116, 122, 27, 22) || hit(663, 163, 18, 8);
  }

  private tally(): L { const n = ` (${this.got}/${PAPERS.length})`, { id, en } = BOSS.mission; return { id: id + n, en: en + n }; }

  protected override walked(): void {
    for (const p of this.papers) {
      if (!p.visible || Math.hypot(p.x - this.pos.x, p.y - this.pos.y) > 19) continue;
      p.setVisible(false); this.got++; sfx('click');
      if (this.got === PAPERS.length) { this.find('meja').reach = 38; this.hud.mission(BOOKS.desk); } else this.hud.mission(this.tally());
    }
  }

  protected override goalNpc(): Npc | null { return this.sorted ? this.find('bos') : this.got === PAPERS.length ? this.find('meja') : null; }

  protected override async meet(n: Npc): Promise<void> {
    this.stand();
    if (n.who === 'teman') return this.tempt();
    if (n.who === 'meja') {
      this.busy = true; this.halt(); this.hud.prompt(null);
      await this.step(sortReceipts());
      this.sorted = true; n.reach = 0;
      this.pose(9);
      await this.step(this.say(BOOKS.gap));
      this.hud.mission(BOOKS.report);
    } else if (this.sorted) return this.confess();
    else await this.step(this.say([BOOKS.wait]));
    this.busy = false;
  }

  private async confess(late = false): Promise<void> {
    const honest = await this.step(this.ask(BOOKS.ask, [BOOKS.honest, BOOKS.cover], ['baik', 'tengil'], true)) === 0;
    await this.end(!honest ? 'bad' : late ? 'tried' : 'good');
  }

  protected override async late(): Promise<void> {
    this.focus = this.find('bos');
    await this.step(this.say([BOOKS.late]));
    await this.confess(!this.sorted);
  }
}

/** Ibu: petunjuk, kunci, obat, dan air dicari di rumah, lalu diantar sebelum terlambat. */
export class MotherScene extends Memory {
  private has = new Set<'kunci' | 'obat' | 'air'>();
  private held!: Phaser.GameObjects.Image[];
  private note!: Phaser.GameObjects.Image;
  constructor() { super('ibu', 'k-rumah', 'lapang', 'ibu', MOTHER); }

  protected override build(): void {
    super.build();
    this.person('ibu', 187, 257, 44, { cut: 13, tall: 50 }); this.person('teman', 360, 408, 34);
    this.note = this.add.image(486, 326, 'kertas').setDepth(-4);
    const spot = (who: string, x: number, y: number, reach: number, side = 1, tall = 40) => this.npcs.push({ who, x, y, reach, side, tall, verb: HOUSE.look, sprite: this.add.sprite(0, 0, 'kertas').setVisible(false) });
    spot('rak', 297, 133, 28, 0.7, 42); spot('gelas', 203, 154, 26); spot('kendi', 352, 143, 22, 1, 26); spot('dapur', 433, 148, 30, 0.45, 34);
    spot('peti', 577, 157, 28, 0.9, 34); spot('meja', 561, 289, 28, 0.9, 32); spot('bangku', 159, 348, 28, 0.8, 24); spot('catatan', 486, 332, 26, 1, 22);
    this.held = [this.add.image(0, 0, 'obat'), this.add.image(0, 0, 'gelas', 0)].map((i) => i.setOrigin(0.5, 1).setDepth(9000));
  }

  /** Hanya rak obat yang disebut Ibu; kertas dan kuncinya tetap dicari sendiri. */
  protected things() { return [[{ x: 297, y: 133 }, 42] as const]; }

  protected override reset(): void {
    super.reset();
    this.pos = { x: 226, y: 280 };
    this.has.clear(); this.note.setVisible(true);
    this.held.forEach((i) => i.setVisible(false));
    this.find('catatan').reach = 26;
  }

  /** Di peta kecil benda tampak sebesar aslinya, tanpa jarak badan Asep. */
  protected override drawn(x: number, y: number): boolean { return this.blocked(x, y, 0); }
  protected blocked(x: number, y: number, fat = 7): boolean {
    const lane = x > 344 && x < 376 && y < 414;
    if ((x < 130 || x > 590 || y < 132 || y > 356) && !(lane && y > 300)) return true;
    const hit = (bx: number, by: number, bw: number, bh: number) => x + fat > bx && x - fat < bx + bw && y > by && y - fat * 0.7 < by + bh;
    return hit(262, 100, 70, 32) || hit(190, 132, 27, 22) || hit(344, 126, 16, 16) || hit(372, 122, 122, 25) || hit(562, 130, 30, 26) || hit(548, 266, 27, 22) || hit(140, 334, 40, 13) || hit(150, 218, 72, 38) || hit(351, 401, 18, 8);
  }

  private take(what: 'kunci' | 'obat' | 'air'): void {
    this.has.add(what); sfx('click');
    this.held[0]!.setVisible(this.has.has('obat')); this.held[1]!.setVisible(this.has.has('air'));
    if (this.has.has('obat') && this.has.has('air')) this.hud.mission(HOUSE.give);
  }

  protected override goalNpc(): Npc | null { return this.has.has('obat') && this.has.has('air') ? this.find('ibu') : null; }

  protected override async meet(n: Npc): Promise<void> {
    const { has } = this;
    this.stand();
    if (n.who === 'teman') return this.tempt();
    if (n.who === 'ibu' && has.has('obat') && has.has('air')) {
      this.held.forEach((i) => i.setVisible(false));
      return this.end('good');
    }
    const line = ((): Say => {
      switch (n.who) {
        case 'ibu': return has.has('obat') ? HOUSE.needWater : MOTHER.afterKind;
        case 'rak':
          if (has.has('obat')) return HOUSE.shelf;
          if (!has.has('kunci')) return HOUSE.locked;
          this.take('obat'); return has.has('air') ? HOUSE.medicineOnly : HOUSE.medicine;
        case 'kendi': if (has.has('kunci')) return HOUSE.jar; this.take('kunci'); return HOUSE.key;
        case 'gelas': if (has.has('air')) return HOUSE.poured; this.take('air'); return HOUSE.water;
        case 'dapur': return HOUSE.kitchen;
        case 'peti': return HOUSE.chest;
        case 'bangku': return HOUSE.bench;
        case 'catatan': return HOUSE.note;
        default: return HOUSE.table;
      }
    })();
    await this.step(this.say([line]));
    this.busy = false;
  }

  protected override frame(time: number, dt: number): void {
    super.frame(time, dt);
    const x = Math.round(this.pos.x), y = Math.round(this.pos.y) - 50, both = this.has.has('obat') && this.has.has('air') ? 6 : 0;
    this.held[0]!.setPosition(x - both, y); this.held[1]!.setPosition(x + both, y);
    gloom.style.opacity = (0.15 + this.worse * 0.6).toFixed(2);
  }
}
