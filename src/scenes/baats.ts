import type { Rasa } from '../content/wajah';
import Phaser from 'phaser';
import { playMusic, sfx } from '../core/audio';
import type { L } from '../core/i18n';
import { save } from '../core/store';
import type { Say } from '../content/club';
import { World, type Npc } from '../game/world';
import type { Point } from '../game/path';
import { realmIntro, type Kind } from '../ui/gt';
import { ALONE, BETWEEN, FIRST, FRIEND, LIGHT, MUM, MUM_GOES, MUM_KNOWS, MUM_TURNS, NEED, ONWARD, PASSED, REALISE, RISEN, SECOND, SOULS, TOLD, WONDER, WORDS, mission, type Soul } from '../content/baats';
import map from '../content/baats-peta.json';

const W = 1200, H = 916, MID = W / 2;
const ROWS = 18, rowY = (b: number) => 82 + 48 * b;
/** Kubur Asep. */
const MINE = { k: 3, b: 13 };
const HOME = { x: map.kolom[MINE.k]!, y: rowY(MINE.b) };
/** Orang-orang yang bisa ditanya, berurutan menurut putaran kamera. Dua yang bertengkar berdiri di tengah jalan sampai arusnya terbelah. */
const PLACES: Record<Soul, Point> = {
  hp: { x: 414, y: 685 }, ihram: { x: 414, y: 589 }, peminum: { x: 414, y: 445 }, selfie: { x: 480, y: 376 }, uang: { x: 414, y: 301 },
  judi: { x: 720, y: 243 }, doa: { x: 786, y: 301 }, sujud: { x: 786, y: 445 }, joget: { x: 722, y: 522 }, tengkar1: { x: 578, y: 541 }, tengkar2: { x: 622, y: 541 },
  mushaf: { x: 786, y: 637 }, makanan: { x: 786, y: 733 }, setang: { x: 700, y: 765 },
};
const STILL = Object.keys(PLACES) as Soul[];
/** Baris tampak samping di umat.png untuk orang yang pergi berjalan. */
const TWIN: Partial<Record<string, number>> = { ihram: 18, sujud: 21 };
/** Lama tiap gambar diam dalam milidetik; yang tidak disebut bernapas pelan. */
const BEAT: Partial<Record<string, number>> = { joget: 300, judi: 240, setang: 110, tengkar1: 480, tengkar2: 480 };
/** Orang yang bangkit (bangkit1-12) tampak samping: barisnya di lembar umat. Dipakai selama ia berjalan menyamping. */
const SIDEWAYS = [20, 18, 21, 15, 14, 22, 23, 16, 24, 17, 25, 19];
const MUM_AT = { x: 603, y: 176 };
/** Lorong tempat arus orang berlari, di jalan dan di sela kolom kubur. */
const LANES = [[582, 600, 618, 562, 638, 590, 610], [774, 786, 798], [402, 414, 426], [931], [269], [1061], [139], [1190], [10]];
/** WAVE = tambahan orang yang baru muncul saat kamera menjauh di akhir. */
const KINDS = 12, CROWD = 120, WAVE = 150;

interface Grave { x: number; y: number; cover: Phaser.GameObjects.Sprite; at: number }
interface Runner { sprite: Phaser.GameObjects.Sprite; shadow: Phaser.GameObjects.Ellipse; grave: Grave | null; x: number; y: number; lane: number; speed: number; at: number; phase: 'nanti' | 'dalam' | 'naik' | 'keluar' | 'geser' | 'lari'; seed: number; /** Arah jalan yang dihaluskan. */ hx: number; hy: number }

const mounds = map.kolom.map((x) => x + (x < MID ? 56 : -56));
const empty = new Set(map.kosong.map(([k, b]) => k! * 100 + b!));

/** Alam Ba'ats: tiupan pertama, hujan, tiupan kedua, dan semua orang keluar dari kubur. Asep mencari tahu, bertemu Ibu, lalu berjalan bersama semua orang ke Mahsyar. */
export class BaatsScene extends World {
  protected override readonly skin = 'asep-putih';
  private graves: Grave[] = [];
  private folk: Runner[] = [];
  private sprouts: Phaser.GameObjects.Sprite[] = [];
  private rain: Phaser.GameObjects.Rectangle[] = [];
  private tint!: Phaser.GameObjects.Rectangle;
  private tripod!: Phaser.GameObjects.Image;
  /** Hujan 1 = deras. Tumbuh 0..1. Mundur 1 = kamera sejauh-jauhnya. */
  private sky = { rain: 0, grow: 1, dim: 1, far: 0 };
  /** 1 = kamera menahan pandangan di atas papan pembuka. */
  private prologue = { v: 1 };
  /** Detik sejak tanah mulai merekah; negatif = belum. */
  private clock = -1;
  private met = new Set<string>();
  private freeWay = false;
  /** Asep sudah sadar keadaannya sendiri. */
  private knows = false;
  private introOnly = false;
  /** Orang yang sedang diajak bicara; arus memutari mereka berdua sekaligus. */
  private partner: Npc | null = null;

  /** Baru bangkit dan dadanya masih sakit. */
  protected override readonly canRun = false;

  constructor() { super('baats', W, H); }

  protected build(): void {
    this.cameras.main.setBackgroundColor('#c8a5a5');
    this.add.image(0, 0, 'baats').setOrigin(0).setDepth(-20);
    this.sprouts = Array.from({ length: 210 }, (_, i) => {
      const x = (i * 193.7) % W, y = 64 + ((i * 97.3) % (H - 70));
      return this.add.sprite(Math.round(x), Math.round(y), 'tunas', 0).setOrigin(0.5, 1).setDepth(-10).setVisible(!this.solid(x, y, 0));
    });
    for (const [k, x] of map.kolom.entries()) for (let b = 0; b < ROWS; b++) {
      if (!empty.has(k * 100 + b)) this.graves.push({ x, y: rowY(b), at: 0, cover: this.add.sprite(x, rowY(b), 'timbun', 0).setDepth(-9) });
    }
    const near = (g: Grave) => Math.hypot(g.x - HOME.x, g.y - HOME.y);
    const others = this.graves.filter((g) => near(g) > 1).sort((a, b) => near(a) - near(b));
    this.folk = Array.from({ length: CROWD + WAVE }, (_, i) => ({
      sprite: this.add.sprite(0, 0, `bangkit${(i * 5) % KINDS + 1}`, 0).setOrigin(0.5, 1), shadow: this.add.ellipse(0, 0, 24, 7, 0x3a2030, 0.35).setDepth(-5),
      grave: i < CROWD ? others[i] ?? null : null, x: 0, y: 0, lane: 0, speed: 0, at: 0, phase: 'dalam', seed: i, hx: 0, hy: 0,
    }));
    for (const g of others) g.at = 0.25 + near(g) / 330 + ((g.x * 7 + g.y * 13) % 17) / 17 * 0.9;
    this.graves.find((g) => near(g) < 1)!.at = 1.4;
    this.npcs = [
      ...STILL.map((who) => this.soul(who, who, PLACES[who], 30)),
      this.soul('teman', 'teman-putih', { x: 0, y: 0 }, 0),
      this.soul('ibu', 'ibu-putih', MUM_AT, 0),
    ];
    this.folk.forEach((f) => { if (f.seed % 3 === 0) f.sprite.setData('rasa', 'takut'); });
    this.find('teman').sprite.setData('rasa', 'takut');
    this.tripod = this.add.image(PLACES.joget.x + 32, PLACES.joget.y + 7, 'tripod').setOrigin(0.5, 1).setDepth(PLACES.joget.y + 7);
    this.tint = this.add.rectangle(0, 0, W, H, 0x56648f).setOrigin(0).setDepth(9500).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.rain = Array.from({ length: 190 }, () => this.add.rectangle(0, 0, 1, 7, 0xdcebf8, 0.55).setAngle(10).setDepth(9600));
  }

  private soul(who: string, sheet: string, at: Point, reach: number): Npc {
    const sprite = this.add.sprite(at.x, at.y, sheet, 0).setOrigin(0.5, 1);
    sprite.setData('shadow', this.add.ellipse(0, 0, 26, 7, 0x3a2030, 0.4).setDepth(-5));
    return { who, ...at, sprite, reach };
  }

  protected override air: Rasa = 'cemas';

  private find(who: string): Npc { return this.npcs.find((n) => n.who === who)!; }

  protected reset(): void {
    this.tweens.killAll();
    Object.assign(this.sky, { rain: 0, grow: 1, dim: 0.72, far: 0 }); this.prologue.v = 1;
    this.clock = -1; this.met.clear(); this.freeWay = this.knows = false; this.partner = null;
    this.pos = { x: HOME.x, y: HOME.y + 10 }; this.sink = 46;
    this.asep.setVisible(false);
    this.graves.forEach((g) => g.cover.setVisible(true).setFrame(0));
    this.folk.forEach((r, i) => {
      r.sprite.setVisible(false).setAlpha(1); r.shadow.setVisible(false);
      Object.assign(r, r.grave ? { phase: 'dalam', x: r.grave.x, y: r.grave.y + 10 } : { phase: i < CROWD ? 'lari' : 'nanti', x: 600, y: H + 60 + (i % 40) * 14 });
      r.speed = 58 + (i * 37) % 46; r.at = (r.grave?.at ?? 0) + 0.85; r.hx = r.hy = 0;
      this.route1(r);
    });
    for (const n of this.npcs) {
      const at = n.who === 'ibu' ? MUM_AT : PLACES[n.who as Soul] ?? { x: 0, y: 0 };
      Object.assign(n, at, { reach: STILL.includes(n.who as Soul) ? 30 : 0, tall: n.who === 'sujud' ? 26 : 48 });
      n.sprite.setAlpha(0).setData('gone', false).setData('up', false).setData('was', undefined);
    }
    this.walker?.refresh();
  }

  /** Lorong berikutnya: yang dekat kuburnya saat baru bangkit, sembarang saat datang dari bawah peta. */
  private route1(r: Runner): void {
    const groups = r.grave && r.phase === 'dalam' ? [...LANES].sort((a, b) => Math.abs(a[0]! - r.x) - Math.abs(b[0]! - r.x)).slice(0, 2) : LANES;
    // Jalan tengah paling ramai.
    const pick = r.phase === 'lari' && Math.random() < 0.5 ? LANES[0]! : groups[Math.floor(Math.random() * groups.length)]!;
    r.lane = pick[Math.floor(Math.random() * pick.length)]!;
  }

  /** Selama pembuka, kuburnya di atas papan. */
  protected override camTarget(): Point {
    const own = this.pos;
    if (this.prologue.v) this.pos = { x: HOME.x, y: HOME.y + 24 + 57 * this.prologue.v };
    const at = super.camTarget();
    this.pos = own;
    return at;
  }

  protected override fit(): void {
    super.fit();
    if (!this.sky.far) return;
    const least = Math.max(this.zoomPx / 2, this.scale.width / W, this.scale.height / H);
    this.zoomPx += (least - this.zoomPx) * this.sky.far;
    this.cameras.main.setZoom(this.zoomPx);
  }

  /** Kubur, gundukan tanah, batu, dan tebing. `pad` = jarak kaki. */
  private solid(x: number, y: number, pad: number): boolean {
    if (y < 58 && Math.abs(x - MID) > 18 - pad) return true;
    const b = Math.round((y - 82) / 48);
    for (let j = b - 1; j <= b + 1; j++) for (let k = 0; k < 8; k++) {
      if (j < 0 || j >= ROWS || empty.has(k * 100 + j)) continue;
      const dy = y - rowY(j);
      if (Math.abs(x - map.kolom[k]!) < 38 + pad && dy > -14 && dy < 17 + pad * 0.5) return true;
      if (Math.abs(x - mounds[k]!) < 13 + pad * 0.6 && dy > -3 && dy < 9 + pad * 0.3) return true;
    }
    return map.batu.some(([bx, by]) => Math.abs(x - bx!) < 13 + pad * 0.8 && y > by! - 9 && y < by! + 4);
  }

  /** Di peta kecil, tiap kubur cukup kotak polos; gundukan, batu, dan orang tidak digambar, begitu juga baris terakhir yang menempel di tepi. */
  protected override drawn(x: number, y: number): boolean {
    if (x < 6 || x > W - 6 || y > H - 6 || (y < 58 && Math.abs(x - MID) > 18)) return true;
    const j = Math.round((y - 82) / 48);
    return j >= 0 && j < ROWS - 1 && Math.abs(y - rowY(j) - 1) < 15 && map.kolom.some((c, k) => !empty.has(k * 100 + j) && Math.abs(x - c) < 38);
  }

  protected blocked(x: number, y: number): boolean {
    if (x < 14 || x > W - 14 || y > H - 6 || y < 24) return true;
    return this.solid(x, y, 6) || STILL.some((k) => { const n = this.find(k); return !!n && n.sprite.alpha > 0 && !n.sprite.getData('gone') && Math.hypot(x - n.x, (y - n.y) * 1.8) < 14; });
  }

  /** Yang belum ditanya; dua yang bertengkar dihitung satu. */
  private unasked(): Npc[] { return this.npcs.filter((n) => STILL.includes(n.who as Soul) && n.who !== 'tengkar2' && !this.met.has(n.who)); }

  /** Siapa saja boleh ditanya, jadi tandanya menunjuk yang terdekat. */
  protected override goalNpc(): Npc | null {
    const far = (n: Npc) => Math.hypot(n.x - this.pos.x, n.y - this.pos.y);
    return this.knows ? null : this.unasked().sort((a, b) => far(a) - far(b))[0] ?? null;
  }

  protected override readonly charted = '#d8a5a8';

  protected override marks(): Point[] { return this.knows ? [{ x: MID, y: 60 }] : this.unasked(); }

  /** Hanya pembukanya, untuk pintasan ?pembuka. */
  async showIntro(): Promise<void> { this.introOnly = true; await this.play(); this.introOnly = false; }

  protected async story(): Promise<void> {
    this.hud.layer.hidden = true;
    playMusic('grave');
    await this.step(realmIntro(2, true));
    if (this.introOnly) { await this.rest(500); return this.quit(); }
    await this.trumpet();
    this.hud.layer.hidden = false;
    this.feel('sakit'); this.pace = 0.5;
    await this.step(this.say(RISEN, () => this.pose(0)));
    await this.tour();
    await this.step(this.say(WONDER, () => { this.feel('takut'); this.pose(0); }));
    this.feel('sakit'); this.pose(0);
    this.hud.mission(mission(0));
    this.busy = false;
  }

  /** Kamera berhenti di tiga orang saja, dari bawah kanan sampai atas kiri, supaya seluruh tempatnya tersapu. Siapa mereka tidak diceritakan. */
  private async tour(): Promise<void> {
    this.hud.layer.hidden = true;
    const eye = (this.watch = { x: this.pos.x, y: this.pos.y });
    const pan = async () => {
      for (const to of [PLACES.setang, PLACES.sujud, PLACES.uang, this.pos]) {
        const ms = 700 + Math.hypot(to.x - eye.x, to.y - eye.y) * 2;
        this.tween(eye, { x: to.x, y: to.y }, ms, 'Sine.inOut');
        await this.rest(ms + (to === this.pos ? 150 : 1000));
      }
    };
    await Promise.all([pan(), this.step(this.say(TOLD, undefined, 1900))]);
    this.watch = null;
    this.hud.layer.hidden = false;
  }

  private async trumpet(): Promise<void> {
    playMusic(null);
    await this.rest(900);
    // Tiupan pertama: cahaya padam dan rumput layu.
    sfx('sangkakala1');
    if (!this.calm) this.cameras.main.shake(5200, 0.0012);
    this.tween(this.sky, { dim: 1 }, 4200, 'Sine.inOut'); this.tween(this.sky, { grow: 0 }, 5200, 'Linear');
    await this.rest(1400);
    await this.step(this.say(FIRST, undefined, 2200));
    await this.rest(3000);
    // Di antara dua tiupan: hening, hujan, lalu tumbuh.
    playMusic('hujan');
    this.tween(this.sky, { rain: 1 }, 900); this.tween(this.sky, { grow: 1 }, 5200, 'Linear');
    await this.rest(1000);
    await this.step(this.say(BETWEEN, undefined, 1900));
    await this.rest(700);
    playMusic(null); this.tween(this.sky, { rain: 0 }, 900);
    await this.rest(1500);
    sfx('sangkakala');
    this.tween(this.sky, { dim: 0 }, 6500, 'Sine.inOut');
    if (!this.calm) this.cameras.main.shake(8500, 0.0014);
    await this.rest(1500);
    await this.step(this.say(SECOND, undefined, 1500));
    sfx('rekah');
    if (!this.calm) this.cameras.main.shake(3200, 0.0022, true);
    this.clock = 0;
    this.tween(this.prologue, { v: 0 }, 2600, 'Sine.inOut');
    for (const k of STILL) this.tweens.add({ targets: this.find(k).sprite, alpha: 1, delay: 2500, duration: 400 });
    await this.rest(2100);
    this.feel('takut'); this.pose(9); this.asep.setVisible(true);
    this.tween(this, { sink: 0 }, 800, 'Back.out');
    await this.rest(1000);
    playMusic('baats');
    this.pose(0);
    this.tween(this.pos, { y: HOME.y + 27 }, 420, 'Sine.inOut');
    await this.rest(900);
    this.walker.refresh();
  }

  protected override async meet(n: Npc): Promise<void> {
    const who = n.who as Soul, key = who === 'tengkar2' ? 'tengkar1' : who, tale = SOULS[who], words = WORDS[key], prone = who === 'sujud' && !n.sprite.getData('up');
    this.partner = n;
    // Berdiri di sampingnya, supaya tidak menutupi orangnya. Yang bersujud kepalanya di kanan, HP yang selfie dan tripod yang joget juga.
    const left = ['sujud', 'tengkar1', 'joget', 'selfie'].includes(who) || (who !== 'tengkar2' && this.pos.x < n.x);
    await this.guide(n.x + (prone ? -44 : left ? -33 : 33), n.y + 1);
    let last = tale.open.at(-1)!, knew = this.met.has(key);
    if (tale.open.length > 1) await this.step(this.say(tale.open.slice(0, -1)));
    if (prone) { n.tall = 48; n.sprite.setData('up', true); await this.rest(700); }
    // Tidak semua pilihan harus diambil. Pertanyaan lanjutannya baru muncul setelah sebabnya diketahui, dan hanya pamit yang mengakhiri percakapan.
    const asks: [L, Say[], Kind][] = [[words.how, tale.died, 'netral'], [...tale.snark, 'tengil']];
    let joked = 0;
    for (;;) {
      const pick = await this.step(this.ask(last, [...asks.map(([q]) => q), words.leave], [...asks.map((a) => a[2]), 'pamit']));
      if (pick >= asks.length) break;
      const [[q, says]] = asks.splice(pick, 1) as [[L, Say[], Kind]];
      if (q === words.how) { knew = true; asks.unshift(tale.more); }
      if (q === tale.snark[0]) joked = 1;
      await this.step(this.say(says.slice(0, -1)));
      last = says.at(-1)!;
    }
    await this.step(this.say([tale.bye[joked]!]));
    this.partner = null;
    if (!knew || this.met.has(key)) { this.busy = false; return; }
    this.met.add(key);
    if (!this.knows) this.hud.mission(this.met.size < NEED ? mission(this.met.size) : null);
    // Sakitnya mereda sedikit demi sedikit, sampai ia bisa berjalan biasa.
    this.pace = Math.min(1, this.pace + 0.25);
    if (this.met.size === 1) this.feel('');
    if (who === 'ihram' || who === 'sujud') { n.reach = 0; n.sprite.setData('gone', true); this.walker.refresh(); this.run(this.off(n)); }
    if (tale.end) await this.step(this.say(tale.end));
    if (this.knows) { this.busy = false; return; }
    if (this.met.size < NEED) { this.busy = false; return; }
    this.knows = true;
    await this.realise();
  }

  /** Orang itu pergi ke arah cahaya. */
  private async off(n: Npc, speed = 58): Promise<void> {
    await this.lead(n, { x: 600, y: 40 }, speed);
    this.tween(n.sprite, { alpha: 0 }, 600);
  }

  private async realise(): Promise<void> {
    this.focus = null;
    await this.rest(400);
    await this.step(this.say(REALISE, (s) => { if (s.who) { this.feel('sakit'); this.pose(0); } }));
    this.feel(''); this.pose(0); this.pace = 1;
    // Temannya datang dari bawah dan berlari melewatinya. Kamera mengikutinya sebentar, lalu membiarkannya keluar dari layar.
    const n = this.find('teman'), eye = (this.focus = { ...this.pos }), top = this.pos.y - 95;
    Object.assign(n, { x: this.pos.x + (this.pos.x < MID ? 26 : -26), y: Math.min(H - 10, this.pos.y + 130) });
    n.sprite.setAlpha(1);
    this.tweens.add({
      targets: n, y: this.pos.y - 330, duration: 7000,
      onUpdate: () => { eye.x = n.x; eye.y = Math.max(top, n.y); },
      onComplete: () => this.tween(n.sprite, { alpha: 0 }, 300),
    });
    await this.rest(1100);
    await this.step(this.say(FRIEND, () => this.pose(10), 900));
    await this.step(this.say(PASSED, (line) => { if (line.who) { this.focus = null; this.pose(0); } }));
    this.pose(0);
    this.find('ibu').sprite.setAlpha(1);
    this.freeWay = true; this.hud.mission(LIGHT);
    this.busy = false;
    if (this.atLight()) this.run(this.mum());
  }

  private atLight(): boolean { return this.pos.y < 236 && Math.abs(this.pos.x - MID) < 80; }

  protected override walked(): void { if (this.freeWay && !this.busy && this.atLight()) this.run(this.mum()); }

  /** Ibu mengenali Asep, tetapi hari itu setiap orang sibuk dengan urusannya sendiri. */
  private async mum(): Promise<void> {
    const n = this.find('ibu');
    this.busy = true; this.halt(); this.freeWay = false; this.hud.mission(null); this.stand();
    this.watch = { x: MUM_AT.x, y: MUM_AT.y + 8 };
    n.sprite.setData('back', true);
    await this.rest(900);
    await this.step(this.say(MUM.slice(0, 1)));
    await this.guide(MUM_AT.x - 2, MUM_AT.y + 40);
    await this.step(this.say(MUM.slice(1), () => this.pose(10)));
    n.sprite.setData('back', false);
    this.pose(0);
    await this.rest(700);
    await this.step(this.say([MUM_TURNS, MUM_KNOWS[save.deeds['kenangan-ibu'] ?? 'tried'], ...MUM_GOES], (s) => { if (s === MUM_GOES[0]) { this.feel('takut'); this.pose(0); } }));
    n.sprite.setData('gone', true);
    this.run(this.off(n, 34));
    await this.rest(2300);
    await this.step(this.say(ALONE));
    await this.onward();
  }

  /** Asep ikut arus, dan kamera menjauh sampai ia jadi satu titik di antara semua orang. */
  private async onward(): Promise<void> {
    this.hud.layer.hidden = true;
    this.feel(''); this.pose(0);
    // Gelombang berikutnya datang dari luar layar.
    const low = this.cam.y + this.scale.height / this.zoomPx / 2 + 50, wide = this.scale.width / this.zoomPx / 2 + 30;
    for (const r of this.folk) if (r.phase === 'nanti') {
      r.phase = 'lari'; this.route1(r); r.x = r.lane;
      r.y = Math.abs(r.x - this.cam.x) > wide ? 80 + Math.random() * (H - 80) : low + Math.random() * (H + 60 - low);
    }
    this.tween(this.sky, { far: 1 }, 5200, 'Sine.inOut');
    this.watch = { x: MID, y: 200 };
    await this.rest(1400);
    this.busy = true;
    await this.step(this.say(ONWARD));
    await this.guide(600, 34);
    this.asep.setVisible(false); this.shadow.setVisible(false);
    await this.rest(900);
    await this.quit('next');
  }

  private tween(targets: object, to: object, duration: number, ease = 'Sine.out'): Phaser.Tweens.Tween {
    return this.tweens.add({ targets, ...to, duration: this.calm ? 1 : duration, ease });
  }

  protected override frame(time: number, dt: number): void {
    this.sink = Math.round(this.sink);
    this.shadow.setVisible(this.sink === 0 && this.asep.visible);
    if (this.sky.far) this.fit();
    if (this.clock >= 0) this.clock += dt;
    this.sprouts.forEach((s, i) => { const g = this.sky.grow * 1.5 - (i % 10) / 20; s.setAlpha(g > 0 ? 1 : 0).setFrame(Math.max(0, Math.min(2, Math.floor(g * 3)))); });
    this.tint.setAlpha(this.sky.dim);
    this.fall(time);
    for (const g of this.graves) if (g.cover.visible && this.clock > g.at) { const f = Math.floor((this.clock - g.at) / 0.22) + 1; if (f > 3) g.cover.setVisible(false); else g.cover.setFrame(f); }
    this.folk.forEach((r) => this.move(r, time, dt));
    for (const [i, n] of this.npcs.entries()) this.show(n, i, time);
  }

  private fall(time: number): void {
    const { rain } = this.sky, vw = this.scale.width / this.zoomPx + 40, vh = this.scale.height / this.zoomPx + 20, x0 = this.cam.x - vw / 2, y0 = this.cam.y - vh / 2;
    const wrap = (v: number, m: number) => ((v % m) + m) % m;
    this.rain.forEach((d, i) => {
      const y = wrap(i * 61.7 + (this.calm ? 0 : time * 0.42) - y0, vh);
      d.setVisible(i < this.rain.length * rain).setPosition(x0 + wrap(i * 97.3 - y * 0.18 - x0, vw), y0 + y);
    });
  }

  private show(n: Npc, i: number, time: number): void {
    const s = n.sprite, was = s.getData('was') as Point | undefined, dx = was ? n.x - was.x : 0, dy = was ? n.y - was.y : 0, moving = Math.hypot(dx, dy) > 0.001;
    // Berjalan menyamping: orang yang sama di lembar umat, menghadap ke arah jalannya.
    const twin = moving && Math.abs(dx) > Math.abs(dy) * 0.9 ? TWIN[n.who] : undefined;
    const beat = BEAT[n.who], idle = this.calm ? 0 : n.who === 'selfie' ? Number(time % 2100 < 160) : Math.floor(beat ? time / beat + Number(n.who === 'tengkar2') : time / 620 + i * 0.5) % 2, step = [3, 2, 4, 2][Math.floor(time / 130) % 4]!;
    if (n.who === 'joget') this.tripod.setAlpha(s.alpha);
    s.setData('was', { x: n.x, y: n.y }).setPosition(Math.round(n.x), Math.round(n.y)).setDepth(n.y);
    const prone = n.who === 'sujud' && !s.getData('up'), sheet = prone ? 'sujud-pose' : twin !== undefined ? 'umat' : n.who in TWIN ? n.who : s.texture.key;
    if (s.texture.key !== sheet) s.setTexture(sheet).setOrigin(0.5, 1);
    s.setFlipX(twin !== undefined && dx < 0);
    if (twin !== undefined) s.setFrame(twin * 7 + [0, 1, 0, 2][Math.floor(time / 130) % 4]!);
    else if (!prone) s.setFrame(moving ? step : s.getData('back') || s.getData('gone') ? 2 : idle);
    (s.getData('shadow') as Phaser.GameObjects.Ellipse).setPosition(n.x, n.y - 1).setAlpha(s.alpha * 0.4).setScale(prone ? 2 : 1, 1);
  }

  private move(r: Runner, time: number, dt: number): void {
    const { sprite: s } = r, t = this.clock - r.at;
    if (this.clock < 0 || r.phase === 'nanti') return;
    const x0 = r.x, y0 = r.y; let sink = 0, going = false;
    const go = (tx: number, ty: number) => {
      const dx = tx - r.x, dy = ty - r.y, d = Math.hypot(dx, dy), v = r.speed * dt;
      going = true;
      if (d <= v) { r.x = tx; r.y = ty; return true; }
      r.x += (dx / d) * v; r.y += (dy / d) * v; return false;
    };
    switch (r.phase) {
      case 'dalam': if (t < 0) return; r.phase = 'naik'; s.setVisible(true); // lanjut naik
      case 'naik': // eslint-disable-line no-fallthrough
        sink = Math.round(46 * (1 - Math.min(1, t / 0.7)) ** 2);
        if (t > 1.5 + (r.seed % 7) * 0.35) r.phase = 'keluar';
        break;
      case 'keluar': if (go(r.x, r.grave!.y + 27)) r.phase = 'geser'; break;
      case 'geser': if (go(r.lane, r.grave!.y + 27)) r.phase = 'lari'; break;
      default: {
        // Di ujung lorong semua berbelok ke jalan yang menembus tebing, lalu larut dalam cahaya.
        const top = r.y < 62;
        if (top && Math.abs(r.x - MID) > 16) go(MID + (r.lane - MID > 0 ? 12 : -12), 60); else go(top ? r.x : r.lane, r.y - 40);
        s.setVisible(true).setAlpha(Phaser.Math.Clamp((r.y - 14) / 24, 0, 1));
        if (r.y < 14) { r.y = H + 50 + Math.random() * 60; this.route1(r); r.x = r.lane; }
      }
    }
    // Arusnya terbelah di sekitar dua orang yang bertengkar, juga di sekitar Asep saat ia bertemu Ibu.
    const fight = PLACES.tengkar1.y, meeting = this.watch && !this.sky.far && r.y > 96 && r.y < 330;
    const apart = r.phase === 'lari' && (meeting || (r.y > fight - 20 && r.y < fight + 95)) ? (meeting ? 52 : this.partner?.who.startsWith('tengkar') ? 92 : 58) - Math.abs(r.x - MID) : 0;
    if (apart > 0) r.x += (r.x >= MID ? 1 : -1) * Math.min(apart, 150 * dt);
    // Menghindari Asep dan orang yang sedang berhenti.
    else if (r.phase === 'lari' && this.partner && Math.abs(r.y - this.pos.y - 25) < 65 && Math.abs(r.x - (this.pos.x + this.partner.x) / 2) < 62) {
      const mid = (this.pos.x + this.partner.x) / 2, side = r.x === mid ? (r.seed % 2 ? 1 : -1) : Math.sign(r.x - mid);
      r.x += side * Math.min(62 - Math.abs(r.x - mid), 190 * dt);
    } else if (r.phase === 'lari') for (const o of [this.asep.visible ? this.pos : null, ...this.npcs.filter((n) => n.sprite.alpha > 0.5)]) {
      if (!o) continue;
      const dx = r.x - o.x, dy = r.y - o.y;
      if (Math.abs(dx) < 32 && dy > -16 && dy < 56) r.x += (dx || (r.seed % 2 ? 1 : -1)) > 0 ? 95 * dt : -95 * dt;
    }
    // Saat berbelok, hadapnya ikut: menyamping ke kiri atau kanan, ke depan saat turun, membelakangi saat naik.
    if (Math.abs(r.y - y0) < 60) { const k = Math.min(1, dt * 9); r.hx += ((r.x - x0) / (dt || 1) - r.hx) * k; r.hy += ((r.y - y0) / (dt || 1) - r.hy) * k; } // dihaluskan supaya tidak berkedip saat menghindar
    const dx = r.hx, dy = r.hy, aside = going && Math.abs(dx) > Math.abs(dy) * 1.1, kind = r.seed * 5 % KINDS, sheet = aside ? 'umat' : `bangkit${kind + 1}`;
    if (s.texture.key !== sheet) s.setTexture(sheet).setOrigin(0.5, 1);
    s.setPosition(Math.round(r.x), Math.round(r.y) + sink).setCrop(0, 0, 40, 50 - sink).setDepth(r.y).setFlipX(aside && dx < 0);
    if (aside) s.setFrame(SIDEWAYS[kind]! * 7 + [1, 0, 2, 0][Math.floor(time / (9800 / r.speed) + r.seed) % 4]!); else
    s.setFrame(going ? (dy > 0 ? [5, 0, 6, 0] : [3, 2, 4, 2])[Math.floor(time / (9800 / r.speed) + r.seed) % 4]! : this.calm ? 0 : Math.floor(time / 620 + r.seed * 0.5) % 2);
    r.shadow.setVisible(s.visible && sink === 0).setPosition(r.x, r.y - 1).setAlpha(s.alpha * 0.35);
  }
}
