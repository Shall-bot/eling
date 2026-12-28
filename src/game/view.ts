import type Phaser from 'phaser';

/** Tinggi Asep dalam piksel asli; patokan ukuran untuk semua alam. */
export const ASEP = 48;
/** Tinggi dunia yang terlihat di layar (piksel asli), sama di jendela, HP, dan bahasa apa pun. Asep jadi sekitar 15% tinggi layar. */
const VIEW = 312;
/** Selisih sekecil ini dibiarkan, supaya satu piksel gambar pas bilangan bulat piksel layar dan tetap tajam. */
const NEAR = 0.06;

let reach = 1;

/**
 * Pembesaran dan ukuran kanvas untuk jendela sekarang. Pembesarannya selalu bilangan bulat; kalau tidak pas dengan jendelanya,
 * kanvas digambar sedikit lebih besar lalu dikecilkan halus oleh peramban, jadi jarak kameranya tidak melompat.
 */
export function lens(w = innerWidth, h = innerHeight, dpr = devicePixelRatio || 1, far = reach): { zoom: number; width: number; height: number; exact: boolean } {
  const density = Math.min(3, dpr), pw = w * density, ph = h * density, even = (v: number) => Math.ceil(v / 2) * 2;
  const ideal = Math.min(ph, pw * 0.62) / (VIEW * far), close = Math.max(1, Math.round(ideal)), exact = Math.abs(close - ideal) / ideal < NEAR;
  const zoom = exact ? close : Math.max(1, Math.ceil(ideal)), k = exact ? 1 : zoom / ideal;
  return { zoom, width: even(pw * k), height: even(ph * k), exact };
}

/** Pasang ke kanvas. `far` = seberapa jauh kameranya dibanding alam biasa. */
export function applyLens(scale: Phaser.Scale.ScaleManager, far = reach): void {
  reach = far;
  const { width, height, exact } = lens();
  scale.canvas.style.imageRendering = exact ? 'pixelated' : 'auto';
  scale.setZoom(innerWidth / width);
  scale.resize(width, height);
  // Phaser tidak memperbarui ukuran tampilannya kalau pembesarannya tepat 1.
  Object.assign(scale.canvas.style, { width: `${innerWidth}px`, height: `${(innerWidth * height) / width}px` });
}
