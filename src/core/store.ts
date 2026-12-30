/** Pengaturan dan progres pemain, disimpan di browser. */
export type Lang = 'id' | 'en';
export type Chapter = 'club' | 'grave' | 'memory' | 'baats' | 'mahsyar' | 'hisab' | 'mizan' | 'shirath';

export interface Settings {
  lang: Lang;
  music: number;
  sfx: number;
  instantText: boolean;
}

/** Perbuatan yang tercatat: menolong penuh, sudah berusaha, atau abai dan menyakiti. Bobotnya dihitung nanti di Hisab dan Mizan. */
export type Deed = 'good' | 'tried' | 'bad';

/** dorong: benda di kenangan; kumpul: ambil lalu antar; angin: ruang kedua Hisab. */
const PUZZLES = ['dorong', 'kumpul', 'arus', 'genangan', 'cermin', 'obor', 'angin', 'labirin'] as const;
export type Puzzle = (typeof PUZZLES)[number];

export interface Save {
  settings: Settings;
  /** Pemain sudah pernah menggerakkan Asep, jadi petunjuk geraknya tidak perlu tampil lagi, juga di permainan baru. */
  knowsMove: boolean;
  /** Jenis puzzle yang pengenalannya sudah pernah diputar; tiap jenis cukup sekali. */
  shown: Puzzle[];
  /** Bab terjauh yang bisa dilanjutkan; null berarti belum pernah main. */
  chapter: Chapter | null;
  /** Keadaan kubur setelah pertanyaan malaikat; null berarti belum ditanya. */
  grave: 'wide' | 'narrow' | null;
  deeds: Record<string, Deed>;
  /** Berapa area dan level Mahsyar yang sudah dilewati, menurut AREAS. */
  area: number;
  /** Berapa ruang Hisab yang sudah dilewati. */
  hall: number;
  /** Kebaikan yang diambil orang yang dizalimi, dan beban mereka yang pindah ke Asep. Dipakai di Mizan. */
  lost: number;
  burden: number;
  /** Hasil timbangan, menentukan keadaan Asep di Shirath; null berarti belum ditimbang. */
  mizan: 'good' | 'even' | 'bad' | null;
}

/** Arus manusia dan geode masing-masing dua level; kedua genangan ada dalam satu adegan. */
export const AREAS = ['mahsyar1', 'mahsyar1b', 'mahsyar2', 'mahsyar3', 'mahsyar3b', 'mahsyar4'] as const;
export const HALLS = ['hisab1', 'hisab2'] as const;

const KEY = 'eling:v1';
const CHAPTERS: readonly Chapter[] = ['club', 'grave', 'memory', 'baats', 'mahsyar', 'hisab', 'mizan', 'shirath'];

export function defaults(): Save {
  return {
    settings: {
      lang: 'id',
      music: 0.6,
      sfx: 0.8,
      instantText: false,
    },
    knowsMove: false,
    shown: [],
    chapter: null,
    grave: null,
    deeds: {},
    area: 0,
    hall: 0,
    lost: 0,
    burden: 0,
    mizan: null,
  };
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const count = (v: unknown, max: number) => (typeof v === 'number' && Number.isInteger(v) ? Math.min(max, Math.max(0, v)) : 0);
const unit = (v: unknown, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : fallback;

/** Baca simpanan apa adanya; bagian yang rusak diganti nilai bawaan. */
export function parseSave(raw: string | null): Save {
  const d = defaults();
  if (!raw) return d;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return d;
  }
  if (!isObj(v)) return d;
  const s = isObj(v.settings) ? v.settings : {};
  return {
    settings: {
      lang: s.lang === 'id' || s.lang === 'en' ? s.lang : d.settings.lang,
      music: unit(s.music, d.settings.music),
      sfx: unit(s.sfx, d.settings.sfx),
      instantText: typeof s.instantText === 'boolean' ? s.instantText : d.settings.instantText,
    },
    knowsMove: v.knowsMove === true,
    shown: Array.isArray(v.shown) ? PUZZLES.filter((k) => (v.shown as unknown[]).includes(k)) : [],
    chapter: CHAPTERS.includes(v.chapter as Chapter) ? (v.chapter as Chapter) : null,
    grave: v.grave === 'wide' || v.grave === 'narrow' ? v.grave : null,
    deeds: Object.fromEntries(Object.entries(isObj(v.deeds) ? v.deeds : {}).filter((e): e is [string, Deed] => e[1] === 'good' || e[1] === 'tried' || e[1] === 'bad')),
    area: count(v.area, AREAS.length - 1),
    hall: count(v.hall, HALLS.length - 1),
    lost: count(v.lost, 99),
    burden: count(v.burden, 99),
    mizan: v.mizan === 'good' || v.mizan === 'even' || v.mizan === 'bad' ? v.mizan : null,
  };
}

function read(): Save {
  try {
    return parseSave(localStorage.getItem(KEY));
  } catch {
    return defaults(); // penyimpanan diblokir (mode privat, iframe)
  }
}

export const save: Save = typeof localStorage === 'undefined' ? defaults() : read();

export function persist(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Tetap bisa main, hanya progres tidak tersimpan.
  }
}

/** Mulai permainan baru: progres lama dihapus, pengaturan tetap. */
export function newGame(): void {
  save.chapter = 'club';
  save.shown = [];
  save.grave = null;
  save.area = save.hall = save.lost = save.burden = 0;
  save.mizan = null;
  save.deeds = {};
  persist();
}

/** Alam kubur dimainkan ulang: jawaban dan kenangan lama tidak ikut dihitung. */
export function newGrave(): void {
  save.chapter = 'grave';
  save.grave = null;
  save.area = save.hall = save.lost = save.burden = 0;
  save.mizan = null;
  for (const id of Object.keys(save.deeds)) if (/^(kubur|kenangan)-/.test(id)) delete save.deeds[id];
  persist();
}

/**
 * Wujud sosok amal, ditentukan kenangan dan percakapan di klub; jawaban pertanyaan malaikat menentukan kuburnya. Orang yang tidak diajak bicara tidak dihitung.
 * Rapi kalau kebaikannya lebih banyak. Usaha yang gagal tetap kebaikan kecil, dan sikap (termasuk semua percakapan di klub) berbobot setengah dari perbuatannya.
 */
export function deedsForm(deeds: Record<string, Deed>): 'rapi' | 'kumal' {
  let sum = 0;
  for (const [id, deed] of Object.entries(deeds)) {
    if (!/^(klub|kenangan)-/.test(id)) continue;
    sum += id.endsWith('-sikap') || id.startsWith('klub-') ? (deed === 'bad' ? -1 : 1) : { good: 2, tried: 1, bad: -2 }[deed];
  }
  return sum > 0 ? 'rapi' : 'kumal';
}

/** Catat satu perbuatan. Pemain tidak diberi tahu; hasilnya baru terlihat di alam berikutnya. */
export function record(id: string, deed: Deed): void {
  save.deeds[id] = deed;
  persist();
}
