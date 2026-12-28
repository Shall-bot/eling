import Phaser from 'phaser';
import { device } from './input';

/** Petunjuk gerak tanpa kata-kata, tampil di lantai di samping Asep: tangan mengetuk satu titik, dan tombol WASD atau stik. */
const LETTERS: Record<string, string[]> = {
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  A: ['.###.', '#...#', '#####', '#...#', '#...#'],
  S: ['.####', '#....', '.###.', '....#', '####.'],
  D: ['####.', '#...#', '#...#', '#...#', '####.'],
};
const KEYS = ['W', 'D', 'S', 'A'], SPOT: Record<string, [number, number]> = { W: [0, -16], A: [-16, 0], S: [0, 0], D: [16, 0] };
/** Arah dorongan stik untuk tiap giliran. */
const PUSH: Record<string, [number, number]> = { W: [0, -1], A: [-1, 0], S: [0, 1], D: [1, 0] };
const HAND = [
  '....##.......', '...#oo#......', '...#oo#......', '...#oo#......', '...#oo###....', '...#oo#oo##..', '.###oo#oo#o#.',
  '#oo#oooooooo#', '#ooooooooooo#', '.#oooooooooo#', '..#ooooooooo#', '..#oooooooo#.', '...#ooooooo#.', '...#sssssss#.', '....#######..',
];
const INK = '#2a1c10', PAPER = '#fbf3df', SIDE = '#c0a878', GOLD = '#ffd675', LOOP = 1900;

export class MoveHint {
  private keys: Phaser.GameObjects.Image[];
  private hand: Phaser.GameObjects.Image;
  private base: Phaser.GameObjects.Image;
  private knob: Phaser.GameObjects.Image;
  private ring: Phaser.GameObjects.Ellipse;
  private dots: Phaser.GameObjects.Rectangle[];
  private at: { x: number; y: number } | null = null;

  constructor(scene: Phaser.Scene, private readonly calm: boolean) {
    const T = scene.textures;
    if (!T.exists('tuts')) {
      const c = T.createCanvas('tuts', 15 * 8, 16)!, g = c.getContext();
      const dot = (x: number, y: number, w: number, h: number, color: string) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
      KEYS.forEach((k, i) => [0, 1].forEach((down) => {
        const x = (i * 2 + down) * 15, y = down * 2, n = i * 2 + down;
        dot(x + 1, y, 13, 16 - y, INK); dot(x, y + 1, 15, 14 - y, INK);
        dot(x + 1, y + 1, 13, 14 - y, SIDE); dot(x + 1, y + 1, 13, 11, down ? GOLD : PAPER);
        LETTERS[k]!.forEach((row, r) => [...row].forEach((p, q) => p === '#' && dot(x + 5 + q, y + 4 + r, 1, 1, INK)));
        c.add(n, 0, x, 0, 15, 16);
      }));
      c.refresh();
      const h = T.createCanvas('tangan', 13, 15)!, hg = h.getContext();
      HAND.forEach((row, y) => [...row].forEach((p, x) => { if (p !== '.') { hg.fillStyle = p === '#' ? INK : p === 's' ? '#d6573f' : PAPER; hg.fillRect(x, y, 1, 1); } }));
      h.refresh();
      const disc = (key: string, r: number, fill: string) => {
        const s = r * 2 + 1, t = T.createCanvas(key, s, s)!, tg = t.getContext();
        for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) { const d = Math.hypot(x - r, y - r); if (d <= r + 0.3) { tg.fillStyle = d > r - 0.8 ? INK : fill; tg.fillRect(x, y, 1, 1); } }
        t.refresh();
      };
      disc('stik-alas', 13, SIDE); disc('stik-tuas', 8, PAPER);
    }
    this.ring = scene.add.ellipse(0, 0, 16, 8).setStrokeStyle(1.5, 0xffd675).setDepth(-6);
    this.dots = [1, 2, 3].map(() => scene.add.rectangle(0, 0, 2, 2, 0xffd675).setDepth(-6));
    this.keys = KEYS.map((_, i) => scene.add.image(0, 0, 'tuts', i * 2).setOrigin(0.5, 1).setDepth(9000));
    this.hand = scene.add.image(0, 0, 'tangan').setOrigin(5 / 13, 0).setDepth(9001);
    this.base = scene.add.image(0, 0, 'stik-alas').setDepth(9000);
    this.knob = scene.add.image(0, 0, 'stik-tuas').setDepth(9001);
    this.hide();
  }

  get shown(): boolean { return !!this.at; }
  show(x: number, y: number): void { this.at = { x: Math.round(x), y: Math.round(y) }; }
  hide(): void { this.at = null; for (const o of [this.ring, this.hand, this.base, this.knob, ...this.dots, ...this.keys]) o.setVisible(false); }

  update(time: number): void {
    if (!this.at) return;
    const { x, y } = this.at, p = this.calm ? 0.8 : (time % LOOP) / LOOP, pad = device === 'pad';
    const tx = x + 48, ty = y - 6;
    // Tangan mendekat, mengetuk, lalu menjauh; titik-titik menunjukkan Asep akan jalan ke sana.
    const away = this.calm ? 0 : p < 0.34 ? 1 - p / 0.34 : p < 0.62 ? 0 : Math.min(1, (p - 0.62) / 0.3);
    this.hand.setVisible(!pad).setPosition(tx + Math.round(away * 9), ty - 1 + Math.round(away * 9) + (p > 0.36 && p < 0.46 ? 1 : 0));
    const grow = Math.min(1, Math.max(0, (p - 0.38) / 0.12));
    this.ring.setVisible(!pad && grow > 0).setPosition(tx, ty).setSize(6 + 12 * grow, 3 + 6 * grow).setAlpha(p > 0.92 ? (1 - p) / 0.08 : 1);
    this.dots.forEach((d, i) => d.setVisible(!pad && p > 0.5 + i * 0.08).setPosition(x + 19 + i * 7, y - 2 - i).setAlpha(this.ring.alpha));
    const turn = this.calm ? -1 : Math.floor(time / 480) % 4;
    this.keys.forEach((k, i) => { const [kx, ky] = SPOT[KEYS[i]!]!; k.setVisible(device === 'key').setPosition(x - 46 + kx, y + 3 + ky).setFrame(i * 2 + (turn === i ? 1 : 0)); });
    const [dx, dy] = PUSH[KEYS[turn] ?? ''] ?? [0, 0];
    this.base.setVisible(pad).setPosition(tx - 4, ty - 6);
    this.knob.setVisible(pad).setPosition(tx - 4 + dx * 5, ty - 6 + dy * 5);
  }
}
