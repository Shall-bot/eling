import type Phaser from 'phaser';

/** Jejak lari Asep: asap di darat, cipratan dan ombak di genangan. Semua digambar kotak per piksel supaya senada dengan gambarnya. */
interface Bit { kind: 'asap' | 'tetes' | 'riak'; x: number; y: number; z: number; vx: number; vy: number; vz: number; r: number; age: number; life: number }
const SMOKE = [0xfffaf0, 0xe6d8c4] as const, WATER = [0xecfaf8, 0xcee8e8, 0x86b2be] as const;
const RIPPLE = 0x86b2be, DEEP = 0x5c8a9c;
/** Laju lari Asep; cipratannya ikut terbawa maju. */
const CARRY = 135;

export class Wake {
  private bits: Bit[] = [];
  private back: Phaser.GameObjects.Graphics;
  private front: Phaser.GameObjects.Graphics;
  private last = 0;

  constructor(scene: Phaser.Scene) { this.back = scene.add.graphics(); this.front = scene.add.graphics(); }

  clear(): void { this.bits = []; this.last = 0; this.back.clear(); this.front.clear(); }

  /** `step` = bingkai langkah (ganjil = langkah lebar), 0 kalau tidak lari. (dx, dy) = arah larinya. */
  update(dt: number, at: { x: number; y: number }, step: number, dx: number, dy: number, wet: boolean): void {
    const d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d, rnd = (a: number, b: number) => a + Math.random() * (b - a);
    if (step % 2 && step !== this.last) {
      if (wet) {
        // Air tersibak rendah ke kedua sisi dan tertinggal di belakang, supaya wajah dan badannya tidak tertutup.
        for (let i = 0; i < 9; i++) {
          const side = i % 2 ? 1 : -1, out = rnd(18, 50), fwd = CARRY * rnd(0.1, 0.55);
          this.bits.push({ kind: 'tetes', x: at.x - ux * 6 - uy * side * 15, y: at.y - uy * 2 + ux * side * 5, z: 1, vx: ux * fwd - uy * side * out, vy: (uy * fwd + ux * side * out) * 0.45, vz: rnd(36, 72), r: i < 4 ? 2 : 1, age: 0, life: 0.7 });
        }
        this.bits.push({ kind: 'riak', x: at.x - ux * 6, y: at.y, z: 0, vx: 0, vy: 0, vz: 0, r: 15, age: 0, life: 0.55 });
      } else for (let i = 0; i < 3; i++) {
        this.bits.push({ kind: 'asap', x: at.x - ux * rnd(5, 10) + rnd(-3, 3), y: at.y - 1 + rnd(-1, 1), z: 1, vx: -ux * rnd(6, 20), vy: -uy * rnd(2, 8), vz: rnd(7, 16), r: rnd(1.6, 2.8), age: 0, life: rnd(0.34, 0.5) });
      }
    }
    this.last = step;
    this.back.clear().setDepth(at.y - 0.5); this.front.clear().setDepth(at.y + 0.3);
    this.bits = this.bits.filter((b) => (b.age += dt) < b.life && !(b.kind === 'tetes' && b.z < 0));
    for (const b of this.bits) {
      const k = b.age / b.life;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      const x = Math.round(b.x), y = Math.round(b.y - b.z);
      if (b.kind === 'tetes') {
        b.vz -= 330 * dt;
        this.front.fillStyle(WATER[b.r > 1 ? 0 : 1]).fillRect(x, y, b.r, b.r);
        if (b.r > 1) this.front.fillStyle(DEEP).fillRect(x, y + b.r, b.r, 1);
      } else if (b.kind === 'asap') {
        const r = Math.round(b.r + k * 2.4), g = this.back, a = 0.8 * (1 - k);
        g.fillStyle(SMOKE[1], a).fillRect(x - r + 1, y + r - 1, r * 2 - 2, 1);
        g.fillStyle(SMOKE[0], a).fillRect(x - r + 1, y - r, r * 2 - 2, r * 2 - 1).fillRect(x - r, y - r + 1, 1, r * 2 - 3).fillRect(x + r - 1, y - r + 1, 1, r * 2 - 3);
      } else {
        // Riak tertinggal di belakang: potongan tepi elips yang melebar.
        const rx = b.r + k * 13, ry = rx * 0.34;
        this.back.fillStyle(RIPPLE, 0.9 * (1 - k));
        for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; if (i % 7 !== 3) this.back.fillRect(Math.round(b.x + Math.cos(a) * rx) - 2, Math.round(b.y + Math.sin(a) * ry), 4, 1); }
      }
    }
    if (step && wet) {
      // Ombak yang diterjang badannya: busur buih di sisi depan.
      const lift = step % 2 ? 1 : 0;
      for (let i = -5; i <= 5; i++) {
        const a = Math.atan2(uy, ux) + i * 0.24, x = Math.round(at.x + Math.cos(a) * 19), y = Math.round(at.y + Math.sin(a) * 7), h = Math.max(1, 3 + lift - Math.abs(i) * 0.5) | 0;
        (y < at.y - 2 ? this.back : this.front).fillStyle(DEEP).fillRect(x - 2, y + 2, 5, 1).fillStyle(WATER[2]).fillRect(x - 2, y + 2 - h, 5, h).fillStyle(WATER[0]).fillRect(x - 2, y + 2 - h, 5, 1);
      }
    }
  }
}
