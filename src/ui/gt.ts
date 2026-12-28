import { onLang, setLang, t, type L } from '../core/i18n';
import { applyMusicVolume, sfx } from '../core/audio';
import { landscape } from '../core/orient';
import { persist, save } from '../core/store';
import { T, type Say } from '../content/club';
import { holdInput, pollPad } from '../game/input';
import { DISCLAIMER } from '../content/disclaimer';
import { GO_ON, REALMS } from '../content/realms';

/** Tampilan bergaya baru: balon menempel di kepala tokoh, peta, tombol, dan menu jeda. */
type Props = Record<string, unknown>;
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', props: Props = {}, ...kids: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(tag), props);
  if (cls) e.className = cls;
  e.append(...kids);
  return e;
}
const texts = new Map<HTMLElement, L>();
export function txt<E extends HTMLElement>(e: E, text: L): E { texts.set(e, text); e.textContent = t(text); return e; }
onLang(() => { for (const [e, l] of texts) e.isConnected ? (e.textContent = t(l)) : texts.delete(e); });
export function button(text: L, go: () => void, cls = ''): HTMLButtonElement {
  return txt(el('button', cls, { type: 'button', onclick: () => { sfx('click'); go(); } }), text);
}

export const root = document.querySelector<HTMLDivElement>('#ui')!;
const live = el('div', 'sr'); live.setAttribute('aria-live', 'polite');
const announce = (s: string) => { live.textContent = s; };
export const curtain = el('div', 'tirai');
export const pain = el('div', 'nyeri');
/** Gelap yang merapat dari tepi layar; kuatnya diatur lewat opacity. */
export const gloom = el('div', 'pekat');
root.append(el('div', 'vig'), pain, gloom, curtain, live);

export function segmented<V>(options: [V, L | string][], get: () => V, set: (v: V) => void, watch: (f: () => void) => void): HTMLButtonElement[] {
  const all = options.map(([v, label]) => {
    const b = el('button', '', { type: 'button', onclick: () => { sfx('click'); set(v); } });
    typeof label === 'string' ? (b.textContent = label) : txt(b, label);
    return [v, b] as const;
  });
  const mark = () => all.forEach(([v, b]) => b.setAttribute('aria-pressed', String(v === get())));
  mark(); watch(mark);
  return all.map(([, b]) => b);
}

/* ---- Papan, tombol, dan ajakan bicara ---- */
export interface Hud { /** Nama tempat di atas peta. */ place(name: L): void; /** Yang harus dilakukan pemain, di bawah peta; null = tidak ada. */ mission(text: L | null): void; /** Ajakan di bawah layar, tetap tampil saat Asep jalan. */ note(text: L | null): void; prompt(at: { x: number; y: number } | null, verb?: L): void; /** Tombol kecil untuk mengembalikan barang ke tempat semula. */ redo(go: (() => void) | null, label?: L): void; /** Tombol petunjuk, baru muncul setelah beberapa kali gagal. */ hint(go: (() => void) | null): void; /** Celetukan yang lewat sebentar tanpa menghentikan permainan. */ murmur(text: L | null): void; murmurAt(at: { x: number; y: number }): void; layer: HTMLElement; /** Kanvas peta kecil; hanya tampil di tempat yang punya peta. */ map: HTMLCanvasElement }
export function makeHud(act: () => void, pause: () => void): Hud {
  const talk = el('div', 'ajak', {}, el('kbd', '', {}, 'E'), txt(el('span'), T.talk)); talk.hidden = true;
  const actBtn = button(T.talk, act, 'aksi');
  const pauseBtn = el('button', 'jeda', { type: 'button', onclick: pause }); pauseBtn.setAttribute('aria-label', t(T.pause));
  const note = el('div', 'bantu'); note.hidden = true;
  const talkWord = talk.lastElementChild as HTMLElement;
  let redoGo: (() => void) | null = null, hintGo: (() => void) | null = null, timer = 0, word = T.talk;
  // Huruf di tombolnya mengikuti alat yang dipakai: papan ketik, stik, atau kosong di layar sentuh (lihat input.ts).
  const small = (label: L, go: () => void, cls: string) => { const w = txt(el('span'), label), b = el('button', `ulang ${cls}`, { type: 'button', hidden: true, onclick: () => { sfx('click'); go(); b.blur(); } }, el('kbd'), w); return [b, w] as const; };
  const [redo, redoWord] = small(T.redo, () => redoGo?.(), 'balik'), [hint] = small(T.hint, () => hintGo?.(), 'petunjuk');
  const mutter = el('div', 'gumam'); mutter.hidden = true;
  const map = el('canvas', 'peta', { hidden: true }); map.setAttribute('role', 'img'); map.setAttribute('aria-label', t(T.map));
  const place = el('b'), chart = el('div', 'kotak', {}, place, map);
  const mission = el('p', 'misi', { hidden: true });
  const layer = el('div', 'lapis', { hidden: true },
    el('div', 'hud', {},
      el('div', 'pojok', {}, chart, mission), hint, redo, pauseBtn),
    mutter, talk, actBtn, note);
  root.insertBefore(layer, curtain);
  return {
    layer, map,
    place(name) { txt(place, name); },
    mission(text) { mission.hidden = !text; if (text) txt(mission, text); },
    redo(go, label = T.redo) { redoGo = go; redo.hidden = !go; txt(redoWord, label); },
    hint(go) { hintGo = go; hint.hidden = !go; },
    murmur(text) {
      clearTimeout(timer); mutter.hidden = !text; mutter.classList.toggle('balon', !!text);
      if (text) { txt(mutter, text); announce(t(text)); sfx('dialog'); timer = window.setTimeout(() => { mutter.hidden = true; }, 3400); }
    },
    murmurAt(at) {
      if (mutter.hidden) return;
      const w = mutter.offsetWidth, h = mutter.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, at.x - w / 2)), y = Math.max(64, Math.min(innerHeight - h - 24, at.y - h - 20));
      mutter.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      mutter.style.setProperty('--ekor', `${Math.max(18, Math.min(w - 24, at.x - x))}px`);
    },
    note(text) { note.hidden = !text; if (text) txt(note, text); },
    prompt(at, verb = T.talk) {
      if (word !== verb) { word = verb; txt(talkWord, verb); txt(actBtn, verb); }
      talk.hidden = !at; actBtn.classList.toggle('bisa', !!at);
      (talk.firstElementChild as HTMLElement).textContent = document.documentElement.dataset.device === 'pad' ? 'A' : 'E';
      if (at) talk.style.transform = `translate(${Math.round(at.x)}px,${Math.round(at.y)}px) translate(-50%,-100%)`;
    },
  };
}

/* ---- Balon dialog ---- */
let advance: (() => void) | null = null;
/** Tombol aksi saat dialog terbuka: tuntaskan ketikan, lalu lanjut. Mengembalikan false bila tidak ada dialog. */
export function advanceTalk(): boolean { advance?.(); return !!advance; }
let follow: (() => void) | null = null;
export const updateBubble = () => follow?.();
const calm = matchMedia('(prefers-reduced-motion: reduce)');

type Where = (who: NonNullable<Say['who']>) => { x: number; y: number };
/** Satu balon yang mengetik sendiri. `finish` menuntaskan ketikan dan mengembalikan false bila sudah tuntas. */
function bubble(shade: HTMLElement, line: Say, where: Where, onFull: () => void = () => {}): { finish(): boolean; close(): void } {
  const kind = !line.who ? ' narasi' : line.who === 'munkar' || line.who === 'nakir' ? ' malaikat' : line.who === 'amal' ? ' samar' : line.who === 'rapi' || line.who === 'kumal' ? ` ${line.who}` : '';
  const typed = el('span'), rest = el('span', 'sisa'), b = el('div', `balon${kind}`, {}, typed, rest, el('i', 'lanjut'));
  const start = performance.now(); let full = calm.matches || save.settings.instantText, told = false;
  shade.append(b); live.textContent = t(line.text); sfx('dialog');
  follow = () => {
    const s = t(line.text), n = full ? s.length : Math.min(s.length, Math.floor((performance.now() - start) / 21));
    if (n >= s.length) full = true;
    typed.textContent = s.slice(0, n); rest.textContent = s.slice(n); b.classList.toggle('siap', full);
    if (line.who) {
      const p = where(line.who), w = b.offsetWidth, h = b.offsetHeight, x = Math.max(12, Math.min(innerWidth - w - 12, p.x - w / 2)), y = Math.max(10, p.y - h - 20);
      b.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
      b.style.setProperty('--ekor', `${Math.max(18, Math.min(w - 24, p.x - x))}px`);
    }
    if (full && !told) { told = true; onFull(); }
  };
  follow();
  return { finish() { if (full) return false; full = true; follow?.(); return true; }, close() { b.remove(); follow = null; advance = null; } };
}

/** `hold` = lanjut sendiri sekian milidetik setelah kalimatnya tuntas; tanpa itu menunggu pemain. */
export async function talk(lines: readonly Say[], where: Where, onLine?: (s: Say) => void, hold?: number): Promise<void> {
  const shade = el('div', hold ? 'maju otomatis' : 'maju', { onpointerdown: () => advance?.() });
  root.insertBefore(shade, curtain.nextSibling);
  for (const line of lines) {
    onLine?.(line);
    await new Promise<void>((done) => {
      let over = false;
      const next = () => { if (over) return; over = true; b.close(); done(); };
      const b = bubble(shade, line, where, () => { if (hold) void wait(hold).then(next); });
      advance = () => { if (!b.finish()) next(); };
    });
  }
  shade.remove();
}

/** Balon dengan pilihan jawaban di bawah layar. Mengembalikan nomor pilihan. */
/** Logo kecil di kiri pilihan (tools/ikon.py). Pilihan yang dicatat sebagai amal selalu memakai 'bicara', supaya tidak membocorkan baik buruknya. */
/** Sifat jawaban Asep. Warna dan logonya selalu mengikuti sifat ini, di adegan mana pun: baik kuning berlogo hati, tengil ungu berlogo wajah tertawa, netral putih berlogo balon, pamit putih bersilang. */
export type Kind = 'baik' | 'tengil' | 'netral' | 'pamit';
const MARK: Record<Kind, string> = { baik: 'hati', tengil: 'sinis', netral: 'bicara', pamit: 'silang' };
export function choose(line: Say, where: Where, options: readonly L[], kinds: readonly Kind[] = []): Promise<number> {
  return new Promise((done) => {
    // Klik di luar tombol tidak melepas pilihan yang sedang disorot.
    const shade = el('div', 'maju memilih', { onpointerdown: () => advance?.(), onmousedown: (e: Event) => { if (e.target === shade) e.preventDefault(); } });
    root.insertBefore(shade, curtain.nextSibling);
    let b: ReturnType<typeof bubble> | null = null;
    const open = () => {
      // Jeda singkat supaya ketukan yang menuntaskan ketikan tidak ikut memilih.
      const since = performance.now();
      const list = el('div', 'tanya', {}, ...options.map((o, i) => el('button', kinds[i] ?? 'netral', { type: 'button', onpointerenter: (e: Event) => (e.currentTarget as HTMLElement).focus({ preventScroll: true }), onclick: () => {
        if (performance.now() - since < 400) return;
        sfx('click'); b?.close(); shade.remove(); done(i);
      } }, el('i', `ik ${MARK[kinds[i] ?? 'netral']}`), txt(el('span'), o))));
      list.classList.toggle('banyak', options.length > 3);
      list.dataset.pad = '';
      shade.append(list);
      (list.firstElementChild as HTMLElement).focus({ preventScroll: true });
    };
    b = bubble(shade, line, where, () => queueMicrotask(open));
    advance = () => { b?.finish(); };
  });
}

/* ---- Pembuka alam, seperti game aslinya: layar hitam, bunyi, lalu kartu yang diklik lanjut ---- */
/** Lama alamnya diperlihatkan sebelum papan muncul. */
const LOOK = 1000;
/** Petunjuk lanjut menurut alat yang sedang dipakai. */
const goOn = (): L => GO_ON[(document.documentElement.dataset.device ?? 'key') as keyof typeof GO_ON];
/** `live` = latarnya adegan yang sedang berjalan, yang juga memegang masukan; tanpa itu latarnya gambar alam. */
export async function realmIntro(n: number, live = false): Promise<void> {
  const realm = REALMS[n - 1]!;
  let rest = () => {};
  if (!live) {
    await cover(true);
    holdInput(advanceTalk, () => {}); // tidak ada adegan yang sedang memegang masukan
    rest = pollPad();
    await wait(500);
  }
  const pages = realm.pages.map((p) => txt(el('p'), p));
  const hint = el('small', 'klik', {}, txt(el('span'), goOn()));
  // Judulnya "Nama (Arti)": nama besar, artinya di sampingnya.
  const part = (k: 0 | 1): L => { const cut = (s: string) => s.replace(/\)$/, '').split(' (')[k] ?? ''; return { id: cut(realm.title.id), en: cut(realm.title.en) }; };
  const art = live ? null : el('img', 'latar', { src: `./assets/gt/alam${n}.webp`, alt: '' });
  const card = el('div', 'kartu', {}, el('b', 'nomor', {}, String(n)), el('h2', '', {}, txt(el('span'), part(0)), ' ', txt(el('small'), part(1))), el('div', 'hal', {}, ...pages), hint);
  const layer = el('div', live ? 'maju alam langsung' : 'maju alam', { onpointerdown: () => advance?.() }, ...(art ? [art] : []), card);
  root.insertBefore(layer, curtain.nextSibling);
  if (art) await art.decode().catch(() => {});
  // Alamnya dulu yang terlihat, selama LOOK, baru papannya muncul.
  layer.classList.add('lihat');
  await (art ? wait(600) : cover(false));
  await wait(LOOK);
  layer.classList.add('tampil');
  for (const page of pages) {
    pages.forEach((p) => p.classList.toggle('kini', p === page));
    announce(`${t(realm.title)}. ${page.textContent}`); sfx('dialog');
    await new Promise<void>((done) => { advance = () => { advance = null; done(); }; });
  }
  layer.classList.remove('lihat', 'tampil');
  rest();
  await wait(400);
  layer.remove();
}

/* ---- Layar ---- */
/** Jeda; ikut berhenti selama HP dipegang tegak. */
export const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)).then(landscape);
/** Warna tirai: krem untuk masuk dan keluar kenangan, hitam untuk yang lain. */
export function tone(cream: boolean): void { curtain.classList.toggle('krem', cream); }
export function cover(dark: boolean): Promise<void> { curtain.classList.toggle('buka', !dark); return wait(800); }

/** Penutup: pelajaran yang diklik lanjut satu per satu, lalu kredit (ui/kredit.ts). Logo pembuatnya hanya muncul sekali, di akhir kredit. */
export async function ending(lesson: { text: L; from?: L }[]): Promise<void> {
  holdInput(advanceTalk, () => {});
  const rest = pollPad();
  const layer = el('div', 'maju kata tamat', { onpointerdown: () => advance?.() });
  root.append(layer);
  for (const { text, from } of lesson) {
    layer.replaceChildren(el('div', 'isi', {}, txt(el('p', 'ayat'), text), ...(from ? [txt(el('p', 'dari'), from)] : [])));
    announce(t(text));
    await wait(700); // supaya klik dari dialog sebelumnya tidak melewatinya
    await new Promise<void>((done) => { advance = () => { advance = null; done(); }; });
  }
  layer.remove(); rest();
}
/** Satu layar disclaimer: ketuk untuk lanjut, atau lanjut sendiri setelah `stay` milidetik. */
export async function disclaimer(stay = Infinity): Promise<void> {
  holdInput(advanceTalk, () => {});
  const rest = pollPad();
  const layer = el('div', 'maju kata tamat batas', { onpointerdown: () => advance?.() },
    el('div', 'isi', {}, txt(el('h2'), DISCLAIMER.title), ...DISCLAIMER.text.map((line) => txt(el('p'), line)), txt(el('p', 'sambung'), goOn())));
  root.append(layer);
  announce(DISCLAIMER.text.map(t).join(' '));
  await wait(700); // supaya klik sebelumnya tidak langsung melewatinya
  await new Promise<void>((done) => { let timer = 0; const end = () => { clearTimeout(timer); advance = null; done(); }; if (stay < Infinity) timer = window.setTimeout(end, stay); advance = end; });
  layer.remove(); rest();
}
export function failScreen(): void { root.append(el('div', 'kata', {}, txt(el('p'), T.failed))); }

/* ---- Dialog: jeda, pengaturan, tentang ---- */
export function modal(title: L, body: Node[], buttons: (close: () => void) => HTMLButtonElement[], onClose: () => void = () => {}, look = ''): void {
  if (document.querySelector('dialog[open]:not(.putar)')) return;
  const back = document.activeElement as HTMLElement | null;
  const d = el('dialog', look, {}, txt(el('h2'), title), ...body);
  d.append(el('div', 'kaki', {}, ...buttons(() => d.close())));
  d.addEventListener('close', () => { d.remove(); if (back?.isConnected) back.focus({ preventScroll: true }); onClose(); });
  root.append(d); d.showModal(); d.querySelector<HTMLElement>('.utama')!.focus();
}

export function settingsRows(): HTMLElement[] {
  const s = save.settings;
  const slider = (label: L, value: number, set: (v: number) => void) => el('label', 'baris', {}, txt(el('span'), label),
    el('input', '', { type: 'range', min: '0', max: '100', step: '5', value: String(value * 100), oninput: (e: Event) => { set(Number((e.target as HTMLInputElement).value) / 100); persist(); } }));
  return [
    el('div', 'baris', {}, txt(el('span'), T.language), el('div', 'pasang', {}, ...segmented([['id', 'Indonesia'], ['en', 'English']], () => s.lang, setLang, onLang))),
    slider(T.music, s.music, (v) => { s.music = v; applyMusicVolume(); }),
    slider(T.sfx, s.sfx, (v) => { s.sfx = v; }),
  ];
}

export function pauseMenu(onClose: () => void, quit: () => void): void {
  modal(T.pause, settingsRows(), (close) => [
    button(T.resume, close, 'utama'), button(T.toMenu, () => { close(); quit(); })], onClose, 'kertas atur');
}
