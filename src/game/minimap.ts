import type { Blocked, Point, Walker } from './path';

const DARK = '#17190f';
/** Garis tepi: warna tanahnya sendiri, lebih gelap. */
const shade = (hex: string) => `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.56)).join()})`;

/** Tanda di peta: "!" kuning untuk tujuan, atau warna lain lewat `tint`. */
export type Mark = Point & { tint?: string };
/** gerak = bisa diputar atau digeser (wajik biru), permata = harus dinyalakan (bulat; kuning terang kalau sudah), batu = tidak ada perannya (kotak cokelat kusam). */
export type Spot = Point & { kind: 'gerak' | 'permata' | 'batu'; on?: boolean };
/** Peta kecil seperti di Guardian Tales: hanya tempat yang bisa dilewati, diwarnai polos senada dengan latar tempatnya. Asep (titik merah) selalu di tengah dan petanya yang bergeser; tujuan ditandai "!" kuning. */
export class MiniMap {
  private land: HTMLCanvasElement | null = null;
  private seen = '';
  private last = -1;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly walker: Walker, private readonly tone: string, private readonly drawn: Blocked, /** Lebar dunia yang terlihat di peta, dalam piksel asli. */ private readonly view: number) {}

  /** Digambar ulang hanya saat ukurannya berubah atau ada halangan yang pindah. */
  private ground(k: number, dpr: number): HTMLCanvasElement {
    const now = `${k}|${this.walker.version}`;
    if (this.land && this.seen === now) return this.land;
    const { open, cols, rows, cell } = this.walker.floor(this.drawn), c = document.createElement('canvas'), g = c.getContext('2d')!, s = cell * k, line = Math.max(1, Math.round(dpr)), pad = 2 * line;
    c.width = Math.ceil(cols * s) + 2 * pad; c.height = Math.ceil(rows * s) + 2 * pad; this.seen = now;
    for (const [color, grow] of [[shade(this.tone), line], [this.tone, 0]] as const) {
      g.fillStyle = color;
      open.forEach((ok, i) => { if (ok) { const x = Math.round((i % cols) * s), y = Math.round(Math.floor(i / cols) * s); g.fillRect(pad + x - grow, pad + y - grow, Math.round(((i % cols) + 1) * s) - x + 2 * grow, Math.round((Math.floor(i / cols) + 1) * s) - y + 2 * grow); } });
    }
    return (this.land = c);
  }

  draw(time: number, me: Point, marks: readonly Mark[], calm: boolean, spots: readonly Spot[] = []): void {
    if (time - this.last < 50 && time >= this.last) return;
    this.last = time;
    const el = this.canvas, dpr = Math.min(3, devicePixelRatio || 1), w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
    if (!w || !h) return;
    if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
    const g = el.getContext('2d')!, k = w / this.view, land = this.ground(k, dpr), x0 = Math.round(w / 2 - me.x * k), y0 = Math.round(h / 2 - me.y * k);
    g.clearRect(0, 0, w, h);
    const pad = 2 * Math.max(1, Math.round(dpr));
    g.drawImage(land, x0 - pad, y0 - pad);
    for (const s of spots) {
      const x = x0 + s.x * k, y = y0 + s.y * k, r = Math.max(2.6 * dpr, 13 * k); if (x < -r || y < -r || x > w + r || y > h + r) continue;
      const shape = (q: number) => { g.beginPath(); if (s.kind === 'gerak') { g.moveTo(x, y - q * 1.3); g.lineTo(x + q * 1.3, y); g.lineTo(x, y + q * 1.3); g.lineTo(x - q * 1.3, y); g.closePath(); } else if (s.kind === 'permata') g.arc(x, y, q, 0, 7); else g.rect(x - q * 0.8, y - q * 0.8, q * 1.6, q * 1.6); g.fill(); };
      g.fillStyle = DARK; shape(r + 1.2 * dpr); g.fillStyle = s.kind === 'gerak' ? (s.on ? '#a8f1ff' : '#39b6dc') : s.kind === 'permata' ? (s.on ? '#ffe86a' : '#c0602c') : '#8d7454'; shape(r);
    }
    // Tujuan di luar peta menempel di tepinya, menunjukkan arahnya.
    const size = Math.max(13 * dpr, w * 0.085), bob = calm ? 0 : Math.abs(Math.sin(time / 260)) * 1.5 * dpr;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.font = `800 ${size}px "Alegreya Sans", sans-serif`;
    for (const m of marks) {
      const x = Math.max(size * 0.45, Math.min(w - size * 0.45, x0 + m.x * k)), y = Math.max(size * 0.65, Math.min(h - size * 0.55, y0 + m.y * k)) - bob;
      g.lineWidth = 3 * dpr; g.strokeStyle = DARK; g.strokeText('!', x, y); g.fillStyle = m.tint ?? '#ffe04a'; g.fillText('!', x, y);
    }
    // Asep: titik merah berbingkai putih, dengan lingkaran yang melebar pelan.
    const r = Math.max(3.6 * dpr, w * 0.022), x = w / 2, y = h / 2, dot = (radius: number, color: string) => { g.beginPath(); g.arc(x, y, radius, 0, 7); g.fillStyle = color; g.fill(); };
    if (!calm) { const p = (time % 1600) / 1600; dot(r * (1.4 + p * 1.8), `rgba(255,255,255,${(0.5 * (1 - p)).toFixed(2)})`); }
    dot(r + 2.6 * dpr, DARK); dot(r + 1.6 * dpr, '#fff'); dot(r, '#e8392f');
  }
}
