/** Home yang hidup: tumbuhan diputar sebagai rangkaian gambar (tools/gerak_home.py), dan bunga kamboja benar-benar jatuh dari pohon ke rumput. */
const W = 480, H = 270, COLS = 4, FRAMES = 24, FRAME_MS = 125, TICK = 50;

const picture = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i; };

/** Rumpun bunga di pohon: tempat bunga lepas. */
const BLOSSOMS: [number, number][] = [[301, 112], [326, 72], [332, 142], [353, 92], [370, 54], [394, 74], [406, 104], [427, 69], [447, 122]];
interface Fall { x: number; y: number; from: number; land: number; kind: 0 | 1; turn: number; spin: number; speed: number; swing: number; at: number; rest: number }

/** Garis bukit: rumput mulai di sini. Di sekitar Asep, lentera, dan nisan bunga jatuh di depan mereka. */
const ground = (x: number) => (x > 262 && x < 378 ? 216 : 208 - Math.max(0, x - 240) * 0.08) + Math.random() * 30;

function drop(first: boolean): Fall {
  const [bx, by] = BLOSSOMS[Math.floor(Math.random() * BLOSSOMS.length)]!, x = bx + Math.random() * 14 - 7, flower = Math.random() < 0.3;
  const land = ground(x - 26), y = first ? by + Math.random() * (land - by) : by;
  return { x, y, from: y, land, kind: flower ? 0 : 1, turn: Math.random() * 8, spin: (flower ? 3.2 : 5) + Math.random() * 2, speed: (flower ? 25 : 16) + Math.random() * 7, swing: flower ? 2 : 6, at: Math.random() * 7, rest: 0 };
}

/** Mulai menggerakkan home; mengembalikan penghentinya. Selama belum siap, gambar diam di belakangnya yang terlihat. */
export function wind(plants: HTMLCanvasElement, petals: HTMLCanvasElement, frames: string, blossoms: string): () => void {
  let on = true, id = 0;
  void Promise.all([picture(frames), picture(blossoms)]).then(([sheet, bloom]) => {
    if (!on) return;
    for (const c of [plants, petals]) { c.width = W; c.height = H; }
    const g = plants.getContext('2d')!, p = petals.getContext('2d')!, falls = Array.from({ length: 6 }, () => drop(true));
    let shown = -1, last = performance.now();
    const draw = (now: number) => {
      if (!on) return;
      id = requestAnimationFrame(draw);
      const n = Math.floor(now / FRAME_MS) % FRAMES;
      if (n !== shown) { shown = n; g.clearRect(0, 0, W, H); g.drawImage(sheet, (n % COLS) * W, Math.floor(n / COLS) * H, W, H, 0, 0, W, H); }
      if (now - last < TICK) return;
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      p.clearRect(0, 0, W, H);
      falls.forEach((f, i) => {
        if (f.y < f.land) {
          // Melayang ke kiri sambil berayun; di ujung ayunan jatuhnya melambat, seperti kelopak sungguhan.
          f.at += dt; const s = Math.sin(f.at * 2.1);
          f.y = Math.min(f.land, f.y + f.speed * dt * (0.55 + 0.75 * (1 - s * s))); f.x -= 7 * dt; f.turn += f.spin * dt;
        } else f.rest += dt;
        const sway = f.swing * Math.sin(f.at * 2.1 - Math.PI / 2) * Math.min(1, (f.y - f.from) / 14);
        p.globalAlpha = f.rest > 4 ? Math.max(0, 1 - (f.rest - 4) / 1.5) : 1;
        p.drawImage(bloom, (Math.floor(f.turn) % 8) * 9, f.kind * 9, 9, 9, Math.round(f.x + sway) - 4, Math.round(f.y) - 5, 9, 9);
        if (f.rest > 5.5) falls[i] = drop(false);
      });
      p.globalAlpha = 1;
    };
    id = requestAnimationFrame(draw);
  }, () => { /* gambar diamnya tetap tampil */ });
  return () => { on = false; cancelAnimationFrame(id); };
}
