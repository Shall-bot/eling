import { SOURCES } from '../content/rujukan';
import { CREDITS, S } from '../content/strings';
import { playMusic, wakeAudio } from '../core/audio';
import { t } from '../core/i18n';
import { save } from '../core/store';
import { pollPad } from '../game/input';
import { wind } from './angin';
import { button, cover, el, modal, root, segmented, settingsRows, txt } from './gt';

const ART = ['./assets/gt/menu.png', './assets/gt/logo.png', './assets/gt/asep.png'];
/** Tunggu gambar menu, tapi jangan menahan pemain kalau koneksinya lambat. */
export async function preloadMenu(): Promise<void> {
  const all = Promise.all(ART.map((src) => { const i = new Image(); i.src = src; return i.decode().catch(() => {}); }));
  await Promise.race([all, new Promise((r) => setTimeout(r, 5000))]);
}

/** Menu utama. Selesai saat pemain memilih mulai atau lanjut dan game sudah siap; layar ditinggalkan dalam keadaan hitam. */
export async function mainMenu(ready: Promise<unknown>, loading: { done: number }): Promise<'new' | 'resume'> {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let go!: (how: 'new' | 'resume') => void;
  const started = new Promise<'new' | 'resume'>((r) => { go = r; });
  const midway = save.chapter !== null && save.chapter !== 'club';
  const start = midway ? button(S.resume, () => go('resume'), 'utama') : button(S.start, () => go('new'), 'utama');
  const leaves = el('canvas', 'angin'), petals = el('canvas', 'angin'), still = calm ? () => {} : wind(leaves, petals, './assets/gt/menu-angin.webp', './assets/gt/menu-kembang.png');
  const logo = el('img', '', { src: ART[1]!, alt: 'Eling' });
  const page = el('main', 'menu', {},
    el('div', 'gambar', {}, el('img', '', { src: ART[0]!, alt: '' }), leaves, el('div', 'bayang'),
      el('div', 'duduk', {}, el('i', 'badan'), el('i', 'kepala'), el('i', 'kepala mata')), el('div', 'lentera'), petals),
    el('div', 'gelap'),
    el('header', '', {}, el('h1', '', {}, logo), txt(el('p'), S.subtitle)),
    el('nav', '', {}, start, ...(midway ? [button(S.newGame, () => go('new'))] : []), button(S.settings, openSettings), button(S.about, openAbout)));
  page.dataset.pad = '';
  page.classList.toggle('empat', midway);
  root.append(page);
  start.focus({ preventScroll: true });
  let open = true;
  const rest = pollPad();
  wakeAudio();
  void ready.then(() => open && playMusic('menu', true, { gap: 600 }), () => {});
  void cover(false);

  const how = await started;
  // Game biasanya sudah siap. Kalau belum, tombolnya menunjukkan kemajuan.
  start.disabled = true;
  const label = start.textContent;
  const show = setInterval(() => { start.textContent = `${t(S.loading)} ${Math.round(loading.done * 100)}%`; }, 150);
  try { await ready; } finally { clearInterval(show); start.textContent = label; }
  playMusic(null);
  await cover(true);
  open = false; rest(); still();
  page.remove();
  return how;
}

function openSettings(): void { modal(S.settings, settingsRows(), (close) => [button(S.close, close, 'utama')], undefined, 'kertas atur'); }

function openAbout(): void {
  modal(S.about, [el('div', 'isi', {},
    el('div', 'sampul', {}, el('img', '', { src: ART[1]!, alt: '' })),
    el('div', 'cerita', {}, ...S.aboutText.map((s) => txt(el('p'), s)), el('p', 'tim-kecil', {}, el('b', '', {}, 'Bondowoso Games'), ` ${CREDITS}`)))],
    (close) => [button(S.close, close, 'utama'), button(S.sources, () => { close(); openSources(); })], undefined, 'kertas tentang');
}

/** Satu tab per alam: isi di game di kiri, ayat atau hadisnya di kanan. */
function openSources(): void {
  let at = 0;
  const page = el('div', 'isi');
  const show = () => {
    const s = SOURCES[at]!;
    page.replaceChildren(el('dl', '', {}, ...s.rows.map(([what, where]) => el('div', '', {}, txt(el('dt'), what), txt(el('dd'), where)))),
      el('p', 'catatan', {}, txt(el('b'), S.ownNote), ' ', txt(el('span'), s.own)));
    page.scrollTop = 0;
  };
  const tabs = segmented<number>(SOURCES.map((s, i) => [i, s.realm]), () => at, (i) => { at = i; mark(); show(); }, (f) => { mark = f; });
  show();
  modal(S.sources, [el('div', 'tab', {}, ...tabs), page], (close) => [button(S.close, close, 'utama')], undefined, 'kertas rujukan');
}
let mark: () => void = () => {};
