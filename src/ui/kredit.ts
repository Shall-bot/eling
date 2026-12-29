import { upright } from '../core/orient';
import { NOW, ROLL, SKIP, THEN, type Roll } from '../content/kredit';
import { fetchMusic, musicAt, playMusic, TAMAT } from '../core/audio';
import { holdInput, pollPad } from '../game/input';
import { button, el, root, txt } from './gt';

const at = (name: string) => `./assets/kredit/${name}.jpg`;
const photo = (name: string, alt = '') => el('img', '', { src: at(name), alt });
/** Saat ditahan, gulungannya sekian kali lebih cepat. */
const FAST = 5;
/** Lama mulai dan berhentinya yang halus, detik. */
const START = 1, STOP = 1.4;
/** Logo terakhir diam sampai ketukan lagunya kembali, lalu selesai. */
const STAY = 8400;

/** Bagian gulungan yang sudah lewat (0-1) pada detik `u` dari `total`. */
function travelled(u: number, total: number): number {
  const v = 1 / (total - (START + STOP) / 2), left = total - u;
  if (left <= 0) return 1;
  return u < START ? (v * u * u) / (2 * START) : left < STOP ? 1 - (v * left * left) / (2 * STOP) : v * (u - START / 2);
}

function build(r: Roll): Node[] {
  switch (r.kind) {
    case 'jeda': { const e = el('div'); e.style.height = `${r.vh}vh`; return [e]; }
    case 'judul': return [el('img', 'judul', { src: './assets/gt/logo.png', alt: 'Eling' }), txt(el('p', 'emas'), r.text)];
    case 'tim': return [el('div', 'nama', {}, ...r.people.flatMap(([role, name]) => [el('span', '', {}, role), el('b', '', {}, name)]))];
    case 'slide': {
      const text = el('div', 'tulisan', {}, ...r.lines.map(([cls, line]) => txt(el('p', cls), line))), pic = el('div', `foto ${r.shape ?? ''}`, {}, photo(r.src));
      return [el('div', 'slide', {}, ...(r.flip ? [pic, text] : [text, pic]))];
    }
    case 'kisi': return [txt(el('p', 'besar'), r.title), txt(el('p', 'antar'), r.text), el('div', 'kisi', {}, ...r.items.map(([key, name], n) => {
      const pic = el('div', 'foto ganti', {}, photo(`lama-${key}`), photo(`baru-${key}`), el('i'));
      pic.style.setProperty('--n', String(n % 3)); // berganti satu per satu dari kiri
      return el('div', '', {}, pic, el('p', 'cap', {}, txt(el('b'), name), ' ', txt(el('span'), THEN)));
    }))];
    default: return [txt(el('p', r.kind), r.text)];
  }
}

let ready: HTMLElement[] | null = null;
/** Siapkan gambarnya lebih awal supaya gulungannya tidak tersendat. */
export function preloadCredits(): void { ready ??= ROLL.flatMap(build) as HTMLElement[]; }

/** Kredit bergulir seperti di film: ditahan = cepat, dilewati = langsung ke logo, lalu selesai sendiri. Lagu penutupnya hanya dimulai di sini, dan logonya muncul tepat di hentakan terakhir lagunya. */
export async function credits(): Promise<void> {
  preloadCredits();
  const end = el('img', 'logo', { src: './assets/gt/bondowoso-putih.png', alt: 'Bondowoso Games' });
  const roll = el('div', 'gulung', {}, ...ready!, end), swaps = [...roll.querySelectorAll<HTMLElement>('.ganti')];
  ready = null;
  let fast = false, burst = 0, over = false, finish = () => {}, skip = () => {};
  const layer = el('div', 'maju kredit', {
    onpointerdown: (e: PointerEvent) => { if (!(e.target as HTMLElement).closest('button')) { if (over) finish(); else fast = true; } },
    onpointerup: () => { fast = false; }, onpointercancel: () => { fast = false; }, onpointerleave: () => { fast = false; },
  }, el('div', 'layar', {}, roll), button(SKIP, () => skip(), 'lewati'));
  // Papan ketik dan stik: tombol aksi mempercepat sebentar, tombol jeda melewati.
  holdInput(() => { if (over) finish(); else burst = performance.now() + 900; }, () => skip());
  const rest = pollPad();
  root.append(layer);
  // Musik sebelumnya habis dulu, baru lagunya masuk setengah detik sebelum hentakan pertamanya.
  const begin = TAMAT.first - 0.5;
  // Gulungannya mengikuti lagunya, jadi lagunya ditunggu sebentar kalau belum selesai diunduh.
  await Promise.race([fetchMusic('tamat'), new Promise((r) => setTimeout(r, 5000))]);
  playMusic('tamat', true, { from: begin, gap: 500 });
  const total = TAMAT.length - begin + TAMAT.last;
  await new Promise<void>((done) => {
    let u = 0, rate = 1, rushed = false, last = performance.now(), id = 0, timer = 0;
    finish = () => { cancelAnimationFrame(id); clearTimeout(timer); done(); };
    skip = () => { if (over) finish(); else { rushed = true; u = total; } };
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const h = innerHeight, goal = h / 2 + end.offsetTop + end.offsetHeight / 2; // logo terakhir berhenti di tengah layar
      if (!upright.matches) {
        const quick = fast || now < burst; rushed ||= quick;
        rate += ((quick ? FAST : 1) - rate) * Math.min(1, dt * 5);
        u += dt * rate;
        // Selama tidak dipercepat, gulungannya mengikuti posisi lagunya.
        const at = musicAt('tamat');
        if (!rushed && at >= 0 && u > 1) u += ((((at - begin + TAMAT.length) % TAMAT.length) || u) - u) * Math.min(1, dt * 4);
        roll.style.transform = `translate3d(0,${-goal * travelled(u, total)}px,0)`;
      }
      // Gambar lama berganti jadi yang sekarang begitu seluruhnya terlihat.
      for (const f of swaps) if (!f.classList.contains('sudah')) {
        const r = f.getBoundingClientRect();
        if (r.bottom < h * 0.8) { f.classList.add('sudah'); setTimeout(() => txt(f.nextElementSibling!.lastElementChild as HTMLElement, NOW), 600 + 350 * Number(f.style.getPropertyValue('--n'))); }
      }
      if (u < total) id = requestAnimationFrame(step);
      else {
        over = true; fast = false;
        const at = musicAt('tamat');
        if (at >= 0 && Math.abs(at - TAMAT.last) > 0.3) playMusic('tamat', true, { from: TAMAT.last, again: true, gap: 90 });
        end.classList.add('tiba'); layer.querySelector('.lewati')?.remove();
        timer = window.setTimeout(finish, STAY);
      }
    };
    id = requestAnimationFrame(step);
  });
  layer.classList.add('pergi');
  await new Promise((r) => setTimeout(r, 700));
  layer.remove(); rest();
}
