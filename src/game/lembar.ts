import type Phaser from 'phaser';

/** Lebar satu irisan kertas, dan seberapa tinggi kertas yang terangkat tampak naik di layar. */
const CUT = 4, LIFT = 0.2, CURL = 1.5;

const shade = (tint: number, v: number): number => { const k = v / 255; return (Math.round((tint >> 16) * k) << 16) | (Math.round(((tint >> 8) & 255) * k * 0.985) << 8) | Math.round((tint & 255) * k * 0.94); };

/** Satu lembar yang dibalik dari kiri ke kanan. Kertasnya diiris tipis supaya bisa melengkung: ujung luarnya terangkat dulu, bagian dekat jilidan menyusul. */
export class Leaf {
  private strips: Phaser.GameObjects.Image[] = [];
  private shade: Phaser.GameObjects.Rectangle;
  private wide: number;

  /** `key` = sisi belakang (kertas halaman kanan). `front` = sisi depan yang memuat isi halaman kiri lama, digambar `res` kali lebih rapat. */
  constructor(private readonly scene: Phaser.Scene, private readonly key: string, private readonly front: string, private readonly res: number, private readonly spine: number, private readonly top: number, depth: number) {
    const tex = scene.textures.get(key), { width, height } = tex.getSourceImage();
    this.wide = Math.floor(width / CUT) * CUT;
    for (let i = 0; i * CUT < this.wide; i++) {
      const name = `iris${i}`;
      if (!tex.has(name)) tex.add(name, 0, i * CUT, 0, CUT, height);
      const f = scene.textures.get(front);
      if (!f.has(name)) f.add(name, 0, (width - (i + 1) * CUT) * res, 0, CUT * res, height * res); // jilidan ada di kanan halaman kiri
      this.strips.push(scene.add.image(0, 0, key, name).setOrigin(0, 0).setDepth(depth + i / 1000));
    }
    this.shade = scene.add.rectangle(spine, top, 1, height, 0x1a0c08).setOrigin(0).setDepth(depth - 1);
    this.show(false);
  }

  show(on: boolean): void { this.strips.forEach((s) => s.setVisible(on)); this.shade.setVisible(on); }

  /** `t` 0 = rebah di kiri, 1 = rebah di kanan. */
  private bend(t: number): void {
    const up = Math.sin(Math.PI * t), curl = CURL * up; let x = 0, z = 0;
    this.strips.forEach((s, i) => {
      const u = i / this.strips.length, a = Math.max(0, Math.min(Math.PI, Math.PI * (1 - t) + curl * (0.5 - u))), dx = Math.cos(a) * CUT;
      const left = Math.min(x, x + dx), w = Math.max(0.7, Math.abs(dx) + 0.6), face = Math.abs(Math.cos(a));
      // Sisi yang tegak lebih gelap; bagian yang menghadap cahaya di atas lebih terang.
      const v = Math.round(255 * Math.min(1, 0.6 + 0.4 * face + (a > Math.PI / 2 ? 0 : -0.06 * up)));
      const over = a > Math.PI / 2, r = over ? this.res : 1, key = over ? this.front : this.key;
      if (s.texture.key !== key) s.setTexture(key, `iris${i}`);
      s.setPosition(this.spine + left, this.top - z * LIFT).setScale(w / CUT / r, (1 + z * 0.0007) / r).setTint(over ? shade(0xffffff, v) : shade(this.back, v));
      x += dx; z += Math.sin(a) * CUT;
    });
    // Bayangannya jatuh ke halaman di bawah kertas, sedikit mendahului tepinya.
    const edge = x + (t < 0.5 ? -1 : 1) * 16 * up, from = Math.min(0, edge), to = Math.max(0, edge);
    this.shade.setPosition(this.spine + Math.max(-this.wide, from), this.top).setSize(Math.max(1, Math.min(this.wide, to) - Math.max(-this.wide, from)), this.shade.height).setAlpha(0.34 * up);
  }

  /** Rebahkan di kiri sekarang juga, supaya halaman di bawahnya bisa diganti tanpa terlihat. */
  lay(back = 0xffffff): void { this.back = back; this.show(true); this.bend(0); }
  private back = 0xffffff;

  /** `landed` dipanggil selagi lembarnya masih menutup halaman kanan. */
  turn(duration: number, delay = 0, landed: () => void = () => {}): Promise<void> {
    return new Promise((done) => {
      const at = { t: 0 };
      this.scene.tweens.add({ targets: at, t: 1, delay, duration, ease: 'Sine.inOut',
        onStart: () => { this.show(true); this.bend(0); }, onUpdate: () => this.bend(at.t), onComplete: () => { this.bend(1); landed(); this.show(false); done(); } });
    });
  }
}
