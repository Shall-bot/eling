import type Phaser from 'phaser';
import type { Point } from './path';

/** Besar satu petak gelap dalam piksel dunia, dan ukuran kanvasnya; cukup untuk layar terlebar. */
const CELL = 8, COLS = 200, ROWS = 120;

/** Gelap yang menutupi tempat tanpa cahaya. Digambar di kanvas kecil yang mengikuti kamera, lalu dilubangi di sekitar tiap api. */
export class Night {
  private readonly tex: Phaser.Textures.CanvasTexture;
  private readonly image: Phaser.GameObjects.Image;
  private now = 0;
  private aim = 0;
  private x = 0;
  private y = 0;

  constructor(scene: Phaser.Scene) {
    this.tex = scene.textures.exists('gelap') ? scene.textures.get('gelap') as Phaser.Textures.CanvasTexture : scene.textures.createCanvas('gelap', COLS, ROWS)!;
    this.tex.setFilter(0); // diperbesar halus, jadi tepinya tidak kotak-kotak
    this.image = scene.add.image(0, 0, 'gelap').setOrigin(0).setScale(CELL).setDepth(8950);
  }

  /** Segelap apa tempat yang tidak kena cahaya. */
  set(dark: number, now = false): void { this.aim = dark; if (now) this.now = dark; }

  begin(cam: Point): void {
    this.x = Math.floor(cam.x / CELL) * CELL - (COLS * CELL) / 2; this.y = Math.floor(cam.y / CELL) * CELL - (ROWS * CELL) / 2;
    this.image.setPosition(this.x, this.y).setVisible(this.now > 0.01);
    const g = this.tex.getContext();
    g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, COLS, ROWS); g.fillStyle = `rgba(3, 6, 16, ${this.now})`; g.fillRect(0, 0, COLS, ROWS);
    g.globalCompositeOperation = 'destination-out';
  }

  light(p: Point, radius: number, power = 1): void {
    if (!this.image.visible) return;
    const g = this.tex.getContext(), x = (p.x - this.x) / CELL, y = (p.y - 14 - this.y) / CELL, r = radius / CELL;
    if (x < -r || y < -r || x > COLS + r || y > ROWS + r) return;
    const c = g.createRadialGradient(x, y, r * 0.3, x, y, r);
    c.addColorStop(0, `rgba(0, 0, 0, ${power})`); c.addColorStop(0.55, `rgba(0, 0, 0, ${power * 0.55})`); c.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g.fillStyle = c; g.fillRect(x - r, y - r, r * 2, r * 2);
  }

  end(dt: number): void { if (this.image.visible) this.tex.refresh(); this.now += (this.aim - this.now) * (1 - Math.exp(-dt * 3)); }
}
