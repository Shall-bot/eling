/** Keyboard, sentuh, mouse, dan stik dijadikan satu: arah gerak (-1..1), ketukan tujuan, tombol aksi, dan tombol jeda. */
type Handler = () => void;
type Tap = (x: number, y: number) => void;

const keys = new Set<string>();
const MOVE: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
};
/** Lari. Keyboard: tombol arah yang sama ditekan dua kali, sampai semua dilepas. Joystick sentuh: jempol ditarik jauh melewati lingkarannya. Gamepad: tahan B atau RT. */
export const dash = { on: false };
const TWICE = 400;
let lastKey = '', lastAt = -Infinity;
const ACT = new Set(['KeyE', 'Space', 'Enter']);

let onAct: Handler = () => {};
let onPause: Handler = () => {};
let stick: [number, number] = [0, 0];
let padHeld = new Set<number>();
export type Device = 'key' | 'touch' | 'pad';
export let device: Device = matchMedia('(pointer: coarse)').matches ? 'touch' : 'key';

function use(d: Device): void {
  if (device === d) return;
  device = d;
  document.documentElement.dataset.device = d;
}

/** Panel yang sedang memegang masukan: dialog, atau layar penuh bertanda data-pad (menu, kartu tamat). */
const panel = () => document.querySelector<HTMLElement>('dialog[open]') ?? document.querySelector<HTMLElement>('[data-pad]');
/** Tombol kecil di pojok yang sedang tampil: ulangi (R, Y) dan petunjuk (H, X). */
const press = (sel: string) => { if (!document.querySelector('.maju')) [...document.querySelectorAll<HTMLButtonElement>(sel)].find((b) => b.offsetWidth)?.click(); };
let listening = false;

export function initInput(root: HTMLElement, tap: Tap): HTMLElement {
  if (!listening) listen();
  return touchArea(root, tap);
}

/** Adegan yang sedang main memegang tombol aksi dan jeda. */
export function holdInput(act: Handler, pause: Handler): void { onAct = act; onPause = pause; }

function listen(): void {
  listening = true;
  addEventListener('keydown', (e) => {
    use('key');
    const p = panel();
    if (p) {
      const [dx, dy] = MOVE[e.code] ?? [0, 0], at = document.activeElement;
      const step = dy || (at instanceof HTMLInputElement ? 0 : dx); // kiri-kanan di penggeser tetap mengubah nilainya
      if (step) { e.preventDefault(); shift(p, step); }
      else if (e.code === 'KeyE' && !e.repeat && at instanceof HTMLButtonElement && p.contains(at)) at.click();
      return;
    }
    if (e.code === 'Escape') { e.preventDefault(); onPause(); return; }
    // Tombol HTML yang sedang difokus tetap menangani Enter dan Spasi sendiri.
    if (ACT.has(e.code) && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      if (!e.repeat) onAct();
    }
    if (e.code === 'KeyR' && !e.repeat) press('.balik'); if (e.code === 'KeyH' && !e.repeat) press('.petunjuk');
    if (MOVE[e.code]) {
      e.preventDefault(); keys.add(e.code);
      if (!e.repeat) {
        const now = performance.now();
        if (e.code === lastKey && now - lastAt < TWICE) dash.on = true;
        lastKey = e.code; lastAt = now;
      }
    }
  });
  // Laptop layar sentuh: sentuhan pertama langsung mengganti tampilan tombol.
  addEventListener('pointerdown', (e) => e.pointerType === 'touch' && use('touch'), true);
  addEventListener('keyup', (e) => { keys.delete(e.code); if (!keys.size) dash.on = false; });
  addEventListener('blur', () => { keys.clear(); dash.on = false; stick = [0, 0]; mouse.held = false; });
}
document.documentElement.dataset.device = device;

/** Titik layar (piksel CSS) yang sedang ditahan atau dilewati mouse. */
export const mouse: { at: [number, number] | null; held: boolean } = { at: null, held: false };

/**
 * Seluruh layar: ketuk atau klik memilih tujuan jalan, geser jempol memunculkan joystick di tempat sentuhan,
 * dan mouse yang ditahan sambil digeser membuat tujuan mengikuti kursor.
 */
function touchArea(root: HTMLElement, tap: Tap): HTMLElement {
  const area = document.createElement('div');
  area.className = 'joy';
  area.innerHTML = '<div class="joy-base"><i></i></div>';
  root.prepend(area); // di bawah tombol jeda dan bicara
  const base = area.firstElementChild as HTMLElement;
  const knob = base.firstElementChild as HTMLElement;
  let id = -1, ox = 0, oy = 0, dragged = false;
  const R = 46, SLOP = 12, FAR = R * 1.7;
  area.addEventListener('pointerdown', (e) => {
    if (id !== -1 || e.button !== 0) return;
    id = e.pointerId; ox = e.clientX; oy = e.clientY; dragged = false;
    area.setPointerCapture(id);
    if (e.pointerType === 'mouse') { use('key'); tap(ox, oy); }
  });
  area.addEventListener('pointermove', (e) => {
    const isMouse = e.pointerType === 'mouse';
    if (isMouse) mouse.at = [e.clientX, e.clientY];
    if (e.pointerId !== id) return;
    const dx = e.clientX - ox, dy = e.clientY - oy, d = Math.hypot(dx, dy) || 1, k = Math.min(d, R) / d;
    if (!dragged && d < SLOP) return;
    dragged = true;
    if (isMouse) { mouse.held = true; return; }
    base.style.left = `${ox}px`; base.style.top = `${oy}px`;
    area.classList.add('on');
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    dash.on = d > FAR; area.classList.toggle('lari', dash.on);
    stick = d < 10 ? [0, 0] : [(dx * k) / R, (dy * k) / R];
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    if (e.type === 'pointerup' && e.pointerType !== 'mouse' && !dragged) tap(ox, oy);
    if (e.pointerType !== 'mouse') { dash.on = false; area.classList.remove('lari'); }
    id = -1; stick = [0, 0]; mouse.held = false; knob.style.transform = ''; area.classList.remove('on');
  };
  area.addEventListener('pointerup', end);
  area.addEventListener('pointercancel', end);
  area.addEventListener('pointerleave', () => { mouse.at = null; });
  return area;
}

/** Untuk layar yang tidak memakai gerak, misalnya menu: baca stik terus sampai fungsi yang dikembalikan dipanggil. */
export function pollPad(): () => void {
  if (!listening) listen();
  let open = true;
  const tick = () => { if (open) { readMove(); requestAnimationFrame(tick); } };
  requestAnimationFrame(tick);
  return () => { open = false; };
}

/** Dipanggil tiap frame: membaca stik dan mengembalikan arah gerak. */
export function readMove(): [number, number] {
  let x = stick[0], y = stick[1];
  for (const k of keys) { x += MOVE[k]![0]; y += MOVE[k]![1]; }
  const pad = [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected);
  if (pad) {
    const now = new Set(pad.buttons.flatMap((b, i) => (b.pressed ? [i] : [])));
    const fresh = (i: number) => now.has(i) && !padHeld.has(i);
    const ax = pad.axes[0] ?? 0, ay = pad.axes[1] ?? 0;
    if (now.size || Math.hypot(ax, ay) > 0.3) use('pad');
    const d = panel();
    if (d) padMenu(d, fresh, ay);
    else {
      if (Math.hypot(ax, ay) > 0.25) { x += ax; y += ay; }
      x += (now.has(15) ? 1 : 0) - (now.has(14) ? 1 : 0);
      y += (now.has(13) ? 1 : 0) - (now.has(12) ? 1 : 0);
      const sprint = (q: Set<number>) => q.has(1) || q.has(7);
      if (sprint(now)) dash.on = true; else if (sprint(padHeld)) dash.on = false;
      if (fresh(0)) onAct();
      if (fresh(3)) press('.balik'); if (fresh(2)) press('.petunjuk');
      if (fresh(9)) onPause();
    }
    padHeld = now;
  }
  const len = Math.hypot(x, y);
  return len > 1 ? [x / len, y / len] : [x, y];
}

const itemsOf = (d: HTMLElement) => [...d.querySelectorAll<HTMLElement>('button:not(:disabled), input')];
function shift(d: HTMLElement, by: number): void {
  const items = itemsOf(d), at = items.indexOf(document.activeElement as HTMLElement);
  items[at < 0 ? 0 : (at + by + items.length) % items.length]?.focus();
}

let tilted = false;
function padMenu(d: HTMLElement, fresh: (i: number) => boolean, ay: number): void {
  const tilt = Math.abs(ay) > 0.6;
  if (fresh(13) || (tilt && !tilted && ay > 0)) shift(d, 1);
  if (fresh(12) || (tilt && !tilted && ay < 0)) shift(d, -1);
  tilted = tilt;
  const items = itemsOf(d);
  const el = items[items.indexOf(document.activeElement as HTMLElement)];
  if (el instanceof HTMLInputElement) {
    if (fresh(14) || fresh(15)) { fresh(15) ? el.stepUp() : el.stepDown(); el.dispatchEvent(new Event('input')); }
  } else if (fresh(14) || fresh(15)) shift(d, fresh(15) ? 1 : -1);
  if (fresh(0)) (document.activeElement as HTMLElement | null)?.click();
  if (d instanceof HTMLDialogElement && (fresh(1) || fresh(9))) d.close();
}
