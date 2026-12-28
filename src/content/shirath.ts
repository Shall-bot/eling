import type { L } from '../core/i18n';
import type { Deed } from '../core/store';
import type { Say } from './club';

// BELUM DITINJAU. Dasarnya: jembatan di atas Jahannam yang dilewati dengan kecepatan sesuai amal (Bukhari 7439, Muslim 183 dan 195).
// Bentuk jembatan, gua api, rumah sakit, dan semua ucapannya karangan game ini. Kerangka akhir ceritanya dari game versi pertama.
const l = (id: string, en: string): L => ({ id, en });
const s = (who: Say['who'], id: string, en: string): Say => ({ who, text: l(id, en) });
const n = (id: string, en: string): Say => ({ text: l(id, en) });

export type Fate = 'good' | 'even' | 'bad';
export const MISSION = l('Seberangi jembatannya', 'Cross the bridge');
export const START: Say[] = [
  s('asep', 'Itu... jembatan apa?', 'What... is that bridge?'),
  s('asep', 'Bawahnya jurang. Panasnya sampai sini.', 'There’s a chasm below. I can feel the heat from here.'),
  n('Sekali melangkah, tidak bisa mundur.', 'Once you step forward, there is no going back.'),
];
/** Golongan yang mendahului atau dilewati Asep di jembatan; tampil di bawah layar tanpa menghentikannya. Asalnya dari game versi pertama. Pembagian namanya BELUM dicocokkan ke sumber; laju kilat, angin, burung, dan kuda ada di Muslim 183 dan 195. */
export const CROSSING = {
  kilat: n('Ash-Shiddiqun, orang-orang yang jujur, lewat secepat kilat.', 'Ash-Shiddiqun, the truthful, pass as fast as lightning.'),
  angin: n('Al-‘Alimun, orang-orang yang berilmu, lewat seperti angin kencang.', 'Al-‘Alimun, the people of knowledge, pass like a strong wind.'),
  kuda: n('Asy-Syuhada, yang wafat dalam keadaan syahid, lewat secepat kuda.', 'Ash-Shuhada, those who died as martyrs, pass as fast as a horse.'),
  burung: n('Al-Budala, para kekasih Allah, lewat seperti burung terbang.', 'Al-Budala, the beloved of Allah, pass like flying birds.'),
  jalan: n('Ada yang berjalan seharian, ada yang sebulan. Ada juga yang melangkah gemetar.', 'Some walk for a day, some for a month. Some take every step trembling.'),
  zalim: n('Yang zalim dan yang munafik jatuh.', 'The unjust and the hypocrites fall.'),
};
/** Setelah melihat orang yang jatuh. */
export const WHICH = s('asep', 'Terus... gue yang mana?', 'So... which one am I?');
/** Yang diucapkan Asep di sepanjang jembatan, menurut hasil timbangannya. `at` = seberapa jauh dari awal (0-1). */
export const ALONG: Record<Fate, { at: number; say: Say }[]> = {
  good: [{ at: 0.86, say: s('asep', 'Kok... kaki gue enteng banget.', 'Why... do my feet feel so light?') }],
  even: [
    { at: 0.3, say: s('asep', 'Berat... tapi masih bisa. Pelan-pelan.', 'It’s heavy... but I can do it. Slowly.') },
    { at: 0.68, say: s('asep', 'Dikit lagi. Jangan lihat bawah.', 'Nearly there. Don’t look down.') },
  ],
  bad: [
    { at: 0.15, say: s('asep', 'Kaki gue... kayak ada yang nahan.', 'My feet... it’s like something’s holding them.') },
    { at: 0.48, say: s('asep', 'Orang lain bisa. Kenapa gue nggak?', 'Everyone else can. Why can’t I?') },
    { at: 0.66, say: s('asep', 'Dikit lagi... tolong, dikit lagi...', 'Just a bit more... please, just a bit more...') },
  ],
};
/** Pengganti kalimat kedua di jembatan kalau kitabnya rapi: pemain tahu kenapa ia tetap berat. */
export const SPENT = s('asep', 'Kebaikan gue... habis buat bayar orang yang gue sakitin.', 'My good deeds... they all went to the people I hurt.');
export const SLIP: Say[] = [s('asep', 'Nggak... NGGAK—!', 'No... NO—!')];
export const HOT: Say[] = [s('asep', 'Panas... PANAS! Ampun...!', 'It’s hot... SO HOT! Mercy...!')];
export const REACH: Say[] = [s('asep', 'Terang... Hangat...', 'It’s bright... and warm...')];

export const WEEK: Say[] = [n('Tujuh hari kemudian.', 'Seven days later.')];
/** Begitu Asep membuka mata; setelah ini Ibu dan suster berjalan ke ranjangnya. */
export const AWAKE: Say[] = [s('ibu', 'Asep? Asep! Suster, anak saya bangun!', 'Asep? Asep! Nurse, my son is awake!')];
export const WAKE: Say[] = [
  s('asep', 'Ibu...? Ini... di mana?', 'Mum...? Where... am I?'),
  s('suster', 'Alhamdulillah. Kamu kena serangan jantung, dan koma tujuh hari.', 'Alhamdulillah. You had a heart attack, and were in a coma for seven days.'),
  s('asep', 'Tujuh hari... Jadi yang tadi itu... cuma mimpi?', 'Seven days... So all of that... was just a dream?'),
];
export const STILL: Record<'fell' | 'arrived', Say> = {
  fell: s('asep', 'Tapi panasnya... masih kerasa, Bu.', 'But the heat... I can still feel it, Mum.'),
  arrived: s('asep', 'Tapi cahayanya... masih kerasa, Bu.', 'But the light... I can still feel it, Mum.'),
};
export const MUM: Say[] = [
  s('ibu', 'Yang penting kamu pulang, Nak.', 'What matters is that you came back, dear.'),
  s('asep', 'Bu... maafin Asep, ya.', 'Mum... please forgive me.'),
  s('ibu', 'Dari dulu juga sudah Ibu maafin.', 'I forgave you a long time ago.'),
];
export const LATER: Say[] = [n('Sejak hari itu, hidup Asep berubah.', 'From that day on, Asep’s life changed.')];
/** Kalau ada orang yang pernah disakiti, Asep mau menemui mereka; kalau tidak ada, ia mau pulang dan menjaga Ibu. */
export const CHANGE = {
  sorry: [s('asep', 'Bu, habis ini temenin Asep, ya. Banyak yang harus Asep mintain maaf.', 'Mum, come with me after this. There are a lot of people I need to apologise to.')],
  home: [s('asep', 'Bu, kita pulang. Sekarang giliran Asep yang jagain Ibu.', 'Mum, let’s go home. It’s my turn to look after you.')],
  last: [
    s('ibu', 'Terus... klubnya?', 'And... the club?'),
    s('asep', 'Udah, Bu. Asep udah selesai sama itu.', 'No more, Mum. I’m done with that.'),
    n('Masih ada waktu.', 'There is still time.'),
  ],
};
export const hurt = (deeds: Record<string, Deed>): boolean => Object.entries(deeds).some(([id, d]) => /^(klub|kenangan)-/.test(id) && d === 'bad');

/** Layar pelajaran dari game versi pertama. Terjemahan ayatnya dicocokkan ke quran.nu.or.id dan quran.com (62:8). */
export const LESSON: { text: L; from?: L }[] = [
  { text: l('“Sesungguhnya kematian yang kamu lari darinya pasti akan menemuimu...”', '“The death you are running away from will inevitably come to you...”'), from: l('QS. Al-Jumu’ah 8', 'Qur’an, Al-Jumu’ah 8') },
  { text: l('Siapa yang selamat dan siapa yang tidak, hanya Allah yang tahu. Selama masih hidup, pintu tobat masih terbuka.', 'Only Allah knows who is saved and who is not. While we live, the door of repentance is still open.'), from: l('Wallahu a’lam bish-shawab', 'And Allah knows best') },
];
