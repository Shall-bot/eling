import Phaser from 'phaser';

/** Orang-orang yang mendahului Asep di Shirath. Semua letaknya dihitung dari Asep, jadi tetap pas walau ia berhenti atau melambat. */
export type Pass = 'kilat' | 'angin' | 'kuda' | 'burung';
/** Lama tiap adegan, dan kapan (detik) orangnya lewat di dekat Asep. */
const LONG: Record<Pass, number> = { kilat: 3, angin: 3.4, kuda: 3.6, burung: 5.4 };
export const MOMENT: Record<Pass, number> = { kilat: 1.5, angin: 1.1, kuda: 1, burung: 0.9 };
const clamp = (v: number) => Math.max(0, Math.min(1, v)), smooth = (v: number) => v * v * (3 - 2 * v);
/** Acak yang tetap: benih yang sama selalu memberi angka yang sama. */
const rnd = (n: number) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
const PALE = 0xcfcaff, WHITE = 0xfffdf0;

export class Passers {
  /** Gerak kaget Asep: terangkat, dan melar atau memendek. */
  lift = 0; sx = 1; sy = 1;
  /** Seberapa gelap layarnya menjelang kilat. */
  shade = 0;
  private kind: Pass | null = null;
  private t = 0;
  private bits: Phaser.GameObjects.Graphics;
  private glow: Phaser.GameObjects.Graphics;
  private under: Phaser.GameObjects.Graphics;
  private bolt: Phaser.GameObjects.Sprite;
  private trail: Phaser.GameObjects.Sprite[];
  private ghosts: Phaser.GameObjects.Sprite[];
  private man: Phaser.GameObjects.Sprite;
  private wind: Phaser.GameObjects.Sprite[];
  private horse: Phaser.GameObjects.Sprite;
  private birds: Phaser.GameObjects.Sprite[];

  constructor(scene: Phaser.Scene, private readonly floor: number) {
    const make = (key: string, depth: number) => scene.add.sprite(0, 0, key).setOrigin(0.5, 1).setDepth(depth).setVisible(false);
    this.under = scene.add.graphics().setDepth(250); this.bits = scene.add.graphics().setDepth(330); this.glow = scene.add.graphics().setDepth(8000);
    this.bolt = make('s-petir', -25);
    this.trail = [0, 1, 2, 3].map(() => make('s-kilat', 300));
    this.ghosts = [0, 1, 2, 3, 4, 5].map(() => make('umat', 301).setTint(PALE).setTintMode(Phaser.TintModes.FILL));
    this.wind = [make('s-angin-belakang', 255), make('s-angin', 320)];
    this.horse = make('s-kuda', 310);
    this.man = make('selamat', 312);
    this.birds = Array.from({ length: 13 }, (_, i) => make('s-burung', rnd(i * 3 + 8) < 0.55 ? 305 : 315));
  }

  get active(): boolean { return !!this.kind; }
  start(kind: Pass): void { this.stop(); this.kind = kind; }
  stop(): void {
    this.kind = null; this.t = this.lift = this.shade = 0; this.sx = this.sy = 1;
    for (const g of [this.under, this.bits, this.glow]) g.clear();
    for (const s of [this.bolt, this.man, this.horse, ...this.trail, ...this.ghosts, ...this.wind, ...this.birds]) s.setVisible(false);
  }

  /** `x` = letak Asep. `calm` = tanpa kilatan dan gerak kaget. */
  update(dt: number, x: number, calm: boolean): void {
    if (!this.kind) return;
    this.t += dt;
    if (this.t > LONG[this.kind]) return this.stop();
    this.lift = this.shade = 0; this.sx = this.sy = 1;
    this.under.clear(); this.bits.clear(); this.glow.clear();
    this[this.kind](this.t, x, calm);
    if (calm) { this.lift = 0; this.sx = this.sy = 1; }
  }

  private put(s: Phaser.GameObjects.Sprite, frame: number, x: number, y: number, alpha = 1, turn = 0): void { s.setVisible(alpha > 0).setFrame(frame).setPosition(Math.round(x), Math.round(y)).setAlpha(alpha).setRotation(turn); }
  private dot(x: number, y: number, w: number, color: number, alpha = 1, h = w): void { if (alpha > 0) this.bits.fillStyle(color, alpha).fillRect(Math.round(x), Math.round(y), w, h); }
  private dust(x: number, age: number, seed: number, n = 4, color = 0xd9c3b4): void {
    if (age < 0 || age > 0.6) return;
    for (let i = 0; i < n; i++) { const q = rnd(seed + i), s = Math.round((2 + 4 * q) * (1 - age / 0.75)); if (s > 0) this.dot(x - age * (26 + 40 * q) + q * 10, this.floor - 3 - age * (16 + 26 * rnd(seed * 3 + i)), s, color, 1 - age / 0.6); }
  }

  /** Percikan dulu, lalu sambaran petir dan orangnya melesat, lalu sisa listriknya padam. */
  private kilat(t: number, ax: number, calm: boolean): void {
    const F = this.floor, u = t - MOMENT.kilat, x = -470 + u * 4200, seed = Math.floor(t * 14);
    this.shade = 0.42 * clamp((t - 0.75) / 0.6) * (1 - clamp((t - 1.5) / 0.7));
    if (u > -0.75 && u < 0) for (let i = 0; i < 9; i++) { const q = rnd(i + seed * 7); if (q < 1.05 + u) this.dot(ax - 400 + q * 190, F - 2 - rnd(i * 5 + seed) * 26, 2, q > 0.5 ? WHITE : 0xb9b2ff); }
    if (u > -0.1 && u < 0.34) this.put(this.bolt, Math.floor((u + 0.1) * 9) % 3, ax - 164, F + 18, u < 0.16 ? 1 : 1 - (u - 0.16) / 0.18); else this.bolt.setVisible(false);
    if (u < 0) return;
    const tail = clamp(1 - (u - 0.16) / 0.5);
    this.trail.forEach((s, i) => { const px = -430 + i * 300; this.put(s, (i + Math.floor(t * 12)) % 4, ax + px, F + 4, px < x - 40 ? tail * (0.95 - i * 0.05) : 0); });
    this.ghosts.forEach((s, i) => { const px = -300 + i * 130; this.put(s, 141, ax + px, F, px < x ? clamp(0.75 - u * 1.5) : 0); });
    this.put(this.man, 1, ax + x, F, x < 700 ? 1 : 0, 0.22);
    for (let i = 0; i < 16; i++) { const q = rnd(i + 3), age = u - q * 0.18; if (age > 0 && age < 0.9) this.dot(ax - 400 + q * 832 + age * 30, F - 6 - rnd(i * 7) * 34 + age * age * 60, q > 0.6 ? 3 : 2, q > 0.4 ? WHITE : 0xa9a0ff, 1 - age / 0.9); }
    if (u > 0.1 && u < 0.55) { const k = (u - 0.1) / 0.45, w = Math.sin(k * Math.PI * 2); this.lift = Math.sin(k * Math.PI) * 9; this.sx = 1 - 0.08 * w; this.sy = 1 + 0.1 * w; }
    if (!calm && u < 0.4) this.glow.fillStyle(0xcdc8ff, 0.38 * (1 - u / 0.4)).fillRect(ax - 900, F - 600, 2400, 1000);
  }

  /** Orangnya terbungkus pita angin. */
  private angin(t: number, ax: number): void {
    const F = this.floor, u = t - MOMENT.angin, x = ax - 530 + u * 430, y = F - 7 - Math.abs(Math.sin(t * 5)) * 3, f = Math.floor(t * 16) % 8;
    if (u <= 0) return;
    this.wind.forEach((s) => this.put(s, f, x - 48, y + 18)); this.put(this.man, 2, x, y, 1, 0.16);
    this.sx = 1 - 0.07 * clamp(1 - Math.abs(x - ax - 40) / 190);
    for (let i = 0; i < 10; i++) { const q = rnd(i + 40); this.dot(x - 60 - q * 230 - ((t * 190 * (0.4 + q)) % 120), F - 4 - rnd(i * 9) * 62, Math.round(14 + q * 30), 0xe4ebfb, 0.75 * (1 - q * 0.6), q > 0.5 ? 2 : 1); }
    for (let i = 0; i < 10; i++) this.dust(ax - 540 + i * 95, u - i * 0.22, i * 13 + 5, 4, 0xcfc6d8);
  }

  /** Penunggang kuda yang melompati Asep; Asep merunduk. */
  private kuda(t: number, ax: number): void {
    const F = this.floor, v = 330, u = t - MOMENT.kuda, x = -490 + u * v, leap = clamp((x + 135) / 270), air = leap > 0 && leap < 1, h = air ? Math.sin(leap * Math.PI) * 82 : 0;
    const duck = smooth(clamp((x + 190) / 90) * (1 - clamp((x - 90) / 70)));
    this.sx = 1 + 0.1 * duck; this.sy = 1 - 0.2 * duck;
    if (u <= 0) return;
    this.under.fillStyle(0x14060e, 0.45 - h * 0.003).fillRect(Math.round(ax + x - 42 + h * 0.16), F - 1, Math.round(90 - h * 0.4), 2);
    this.put(this.horse, h > 4 ? (leap < 0.72 ? 2 : 3) : Math.floor(t * 13) % 6, ax + x, F + 2 - h, 1, air ? -Math.cos(leap * Math.PI) * 0.24 : 0);
    for (let i = 0; i < 26; i++) { const px = -490 + i * 0.13 * v; if (px < -135 || px > 133) this.dust(ax + px - 32, u - i * 0.13, i * 17 + 2); }
    for (let k = 0; k < 3; k++) this.dust(ax + 130 + k * 14, u - 625 / v, k * 31 + 9, 6, 0xecdccb);
  }

  /** Orangnya melayang di antara kawanan burung; bulunya berjatuhan. */
  private burung(t: number, ax: number): void {
    const F = this.floor, u = t - MOMENT.burung, at = (w: number) => ax - 510 + w * 260, high = (w: number) => F - 104 - Math.sin(w * 1.7) * 9;
    if (u <= 0) return;
    const x = at(u), y = high(u);
    this.birds.forEach((b, i) => this.put(b, Math.floor(t * 11 + i * 2.3) % 6, x - 70 + rnd(i + 70) * 150 + Math.sin(t * 1.3 + i) * 14, y - 30 + rnd(i * 3 + 8) * 66 + Math.sin(t * 2.1 + i * 2) * 8));
    this.put(this.man, 2, x, y + 24 + Math.sin(t * 4) * 2, 1, 0.42);
    for (let i = 0; i < 12; i++) {
      const w = i * 0.34, age = u - w; if (age <= 0 || age >= 2) continue;
      const px = at(w) + Math.sin(age * 4 + i) * 9, py = high(w) + 8 + age * 34, a = clamp(2 - age);
      this.dot(px, py, 4, 0xfffaf0, a, 1); this.dot(px + 1, py + 1, 4, 0xc9c4da, a, 1);
    }
  }
}
