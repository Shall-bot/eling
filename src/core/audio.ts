import type Phaser from 'phaser';
import { save } from './store';
import { V } from './versi';

type Track = 'menu' | 'club' | 'tiit' | 'grave' | 'lapang' | 'hujan' | 'baats' | 'mahsyar' | 'hisab' | 'mizan' | 'shirath' | 'neraka' | 'pulang' | 'tamat';
type Effect = 'logo' | 'detak' | 'salah' | 'rapi' | 'kumal' | 'geser' | 'cebur' | 'sangkakala' | 'sangkakala1' | 'rekah' | 'terik' | 'bening' | 'nyala' | 'kobar' | 'lembar' | 'bisu' | 'ambil' | 'noda' | 'taruh' | 'miring' | 'jatuh' | 'terjun' | 'kuda' | 'api' | 'bip' | 'dialog' | 'click' | 'jerit';

type Volumed = Phaser.Sound.BaseSound & { volume: number; setVolume(v: number): unknown };

let game: Phaser.Game | null = null;
/** Bertambah tiap ganti musik, supaya musik yang masih menunggu jeda batal kalau sudah ada yang lebih baru. */
let turn = 0;
let current: { key: Track; sound: Volumed; level: number } | null = null;

// Berkas efek aslinya jauh lebih keras daripada musiknya.
const GAIN: Record<Effect, number> = { jerit: 1.5, logo: 1, taruh: 0.6, miring: 1, jatuh: 0.9, terjun: 1.2, kuda: 0.8, api: 0.9, bip: 0.35, detak: 1.2, salah: 1.1, rapi: 0.9, kumal: 1, geser: 0.5, cebur: 0.7, sangkakala: 1.25, sangkakala1: 1.15, rekah: 0.9, terik: 0.9, bening: 0.55, nyala: 0.8, kobar: 0.75, lembar: 0.6, bisu: 0.8, ambil: 0.7, noda: 0.8, dialog: 0.35, click: 0.6 };

export function initAudio(g: Phaser.Game): void {
  game = g;
}

/** Musik menurut urutan ceritanya. Yang sedang main dan dua berikutnya diunduh, sisanya menyusul. */
const ORDER: Track[] = ['menu', 'club', 'tiit', 'grave', 'hujan', 'lapang', 'baats', 'mahsyar', 'hisab', 'mizan', 'shirath', 'neraka', 'pulang', 'tamat'];
const coming = new Map<Track | Effect, Promise<boolean>>();

/** Di situs jadi ada Opus yang ukurannya sekitar separuh MP3 (tools/padatkan.py). Browser yang tidak bisa memutarnya memakai MP3. */
let light = import.meta.env.PROD && new Audio().canPlayType('audio/ogg; codecs="opus"') !== '';

async function decode(key: string, kind: 'opus' | 'mp3'): Promise<AudioBuffer> {
  const reply = await fetch(`./assets/audio/${key}.${kind}${V}`);
  if (!reply.ok) throw new Error(String(reply.status));
  const raw = await reply.arrayBuffer();
  try { return await (game!.sound as Phaser.Sound.WebAudioSoundManager).context.decodeAudioData(raw); }
  catch (e) { if (kind === 'opus') light = false; throw e; }
}

/** Unduh satu suara kalau belum ada. False = gagal; dicoba lagi lain kali. */
export function fetchSound(key: Track | Effect): Promise<boolean> {
  const g = game;
  if (!g) return Promise.resolve(false);
  let job = coming.get(key);
  if (!job) coming.set(key, job = (async () => {
    try {
      g.cache.audio.add(key, light ? await decode(key, 'opus').catch(() => decode(key, 'mp3')) : await decode(key, 'mp3'));
      return true;
    } catch { coming.delete(key); return false; }
  })());
  return job;
}

/** Semua efek; ditunggu sebelum menu tampil. */
export async function fetchEffects(): Promise<boolean> {
  return (await Promise.all((Object.keys(GAIN) as Effect[]).map(fetchSound))).every(Boolean);
}

/** Siapkan musik ini, lalu dua sesudahnya satu per satu supaya tidak berebut jaringan. */
async function ahead(key: Track): Promise<boolean> {
  const got = await fetchSound(key), at = ORDER.indexOf(key);
  void (async () => { for (const k of ORDER.slice(at + 1, at + 3)) await fetchSound(k); })();
  return got;
}

/** Musik menu, dan musik tempat pemain terakhir berhenti, supaya "Lanjutkan" tidak sunyi dulu. */
export function warmMusic(): void {
  const { chapter } = save, first: Track | null = chapter === 'memory' || !chapter ? null : chapter;
  void fetchSound('menu').then(() => first && ahead(first));
}

/** Perubahan volume terakhir tiap suara; yang lebih lama berhenti supaya tidak saling tarik. */
const latest = new WeakMap<Volumed, object>();

/** `from` diberikan untuk suara yang baru diputar: volumenya baru terbaca benar sesaat kemudian. */
function fade(sound: Volumed, to: number, ms: number, done?: () => void, from = sound.volume): void {
  const start = performance.now(), me = {};
  latest.set(sound, me);
  const step = (now: number) => {
    if (!sound.manager || latest.get(sound) !== me) return;
    const k = Math.min(1, (now - start) / ms);
    sound.setVolume(from + (to - from) * k);
    if (k < 1) requestAnimationFrame(step);
    else done?.();
  };
  requestAnimationFrame(step);
}

/** Ganti musik dengan transisi halus; hanya satu musik yang aktif. `from` = mulai dari detik ini, `ease` = lama musik baru muncul pelan-pelan (dan yang lama menghilang), `again` = pindah posisi walau musiknya sama, `gap` = musik lama habis dulu selama ini, baru yang baru mulai (tidak pernah bertumpuk). */
export function playMusic(key: Track | null, loop = true, { from = 0, ease = 0, again = false, gap = 0 } = {}): void {
  if (!game || (current?.key === key && !again)) return;
  const mine = ++turn, waits = gap > 0 && !!current;
  if (current) {
    const old = current.sound;
    fade(old, 0, gap || (again ? 160 : Math.max(700, ease)), () => old.destroy());
    current = null;
  }
  if (!key) return;
  const asked = performance.now(), go = () => {
    const left = waits ? gap - (performance.now() - asked) : 0;
    if (left > 0) setTimeout(() => { if (mine === turn) start(key, loop, from, ease); }, left);
    else if (mine === turn) start(key, loop, from, ease);
  };
  const there = game.cache.audio.exists(key), got = ahead(key);
  if (there) go(); else void got.then((ok) => { if (ok) go(); });
}

function start(key: Track, loop: boolean, from: number, ease: number): void {
  // Pengaturannya dikirim lagi di play(): Phaser mengembalikan volume dan ulangannya ke bawaan kalau hanya diberi `seek`.
  const how = { loop, volume: ease ? 0 : save.settings.music, seek: from }, sound = game!.sound.add(key, how) as Volumed;
  sound.play(how);
  if (ease) fade(sound, save.settings.music, ease, undefined, 0);
  current = { key, sound, level: 1 };
}

/** Detik keberapa musik ini sedang diputar; -1 kalau yang main bukan ini. */
export function musicAt(key: Track): number {
  return current?.key === key ? (current.sound as Volumed & { seek: number }).seek : -1;
}

/** Lagu penutup (tools/penutup_berat.py): hentakan pertamanya, dan hentakan terakhir yang terasa seperti selesai. Sesudah itu lagunya berulang. */
export const TAMAT = { first: 51.2, last: 44.8, length: 57.6, beat: 0.8 };

/** Kecilkan musik yang sedang main, misalnya supaya detak jantung menonjol. 1 = biasa. */
export function dimMusic(level: number): void {
  if (!current) return;
  current.level = level;
  fade(current.sound, save.settings.music * level, 900);
}

/** Setelah pemain mengetuk apa pun, izinkan Phaser bersuara; ketukan di entrance tidak sampai ke Phaser. */
export function wakeAudio(): void {
  if (game?.sound.locked && navigator.userActivation?.hasBeenActive) document.body.dispatchEvent(new MouseEvent('mouseup'));
}

export function applyMusicVolume(): void {
  current?.sound.setVolume(save.settings.music * current.level);
}

export function sfx(key: Effect): void {
  if (!game || save.settings.sfx === 0 || !game.cache.audio.exists(key)) return;
  if (game.sound.locked) return; // jangan menumpuk suara sebelum ada klik pertama
  game.sound.play(key, { volume: save.settings.sfx * GAIN[key] });
}
