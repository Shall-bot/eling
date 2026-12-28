import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });

/** Isi kredit bergulir setelah layar pesan. Faktanya dari papan juara (foto juara.jpg) dan berkas game versi pertama; jangan ditambah tanpa kata user. */
type Line = [cls: 'teks' | 'besar' | 'emas' | 'juara', text: L];
export type Roll =
  | { kind: 'judul' | 'teks' | 'besar'; text: L }
  /** Tulisan dan foto berdampingan dalam satu layar. */
  | { kind: 'slide'; src: string; shape?: 'papan'; flip?: boolean; lines: Line[] }
  /** Semua tempat sekaligus: gambar lama berganti jadi yang sekarang. */
  | { kind: 'kisi'; title: L; text: L; items: [key: string, text: L][] }
  | { kind: 'tim'; people: [role: string, name: string][] }
  | { kind: 'jeda'; vh: number };

const gap = (vh: number): Roll => ({ kind: 'jeda', vh });

export const NOW = l('sekarang', 'now'), THEN = l('dulu', 'then'), SKIP = l('Lewati', 'Skip');

export const ROLL: Roll[] = [
  { kind: 'judul', text: l('Perjalanan Setelah Kematian', 'A Journey After Death') }, gap(20),
  { kind: 'slide', src: 'lama-menu', lines: [
    ['besar', l('Eling lahir dari sebuah lomba.', 'Eling was born from a competition.')],
    ['teks', l('Awal 2024, kami berlima masih semester 2 kuliah. Ada lomba pemrograman game, dan kami memutuskan ikut.', 'In early 2024, the five of us were still in our second semester of university. There was a game programming competition, and we decided to enter.')],
    ['teks', l('Versi pertamanya kami buat dengan Greenfoot. Gambarnya sederhana, tapi Asep sudah ada di sana, dengan sweter yang sama dan nasib yang sama.', 'We made the first version in Greenfoot. The art was simple, but Asep was already there, with the same sweater and the same fate.')],
  ] }, gap(16),
  { kind: 'slide', src: 'lama-kubur', flip: true, lines: [
    ['besar', l('Idenya, memvisualisasikan perjalanan setelah kematian.', 'The idea was to visualise the journey after death.')],
    ['teks', l('Dari alam kubur sampai jembatan Shirath, lewat mata seorang anak muda yang belum siap pulang.', 'From the grave to the bridge of Shirath, through the eyes of a young man who was not ready to go home.')],
    ['teks', l('Kami ingin game ini jadi media edukasi: dimainkan sebentar, lalu direnungkan lebih lama.', 'We wanted the game to teach: something you play for a while, and think about for much longer.')],
    ['emas', l('Eling, dalam bahasa Jawa, artinya ingat.', 'Eling is Javanese for “remember”.')],
  ] }, gap(16),
  { kind: 'slide', src: 'juara', shape: 'papan', lines: [
    ['teks', l('Game kecil itu pulang membawa', 'That little game came home with')],
    ['juara', l('Juara 2', '2nd place')], ['besar', l('tingkat nasional', 'in the national competition')],
    ['emas', l('Lomba Pemrograman Game APSI 2024', 'APSI Game Programming Competition 2024')],
    ['teks', l('Munas APSI PTMA, Universitas Muhammadiyah Metro', 'APSI PTMA National Conference, Universitas Muhammadiyah Metro')],
    ['teks', l('Tapi ceritanya tidak berhenti di sana.', 'But the story did not stop there.')],
  ] }, gap(16),
  { kind: 'kisi', title: l('Lalu Eling dibuat lagi dari awal.', 'Then Eling was made again from scratch.'),
    text: l('Ceritanya sama, tapi semuanya digambar, ditulis, dan disusun ulang: enam alam, teka-teki baru, musik baru, dan percakapan yang ikut menentukan akhirnya. Sekarang Asep bisa ditemani dari HP maupun komputer.', 'The story is the same, but everything was redrawn, rewritten, and rebuilt: six realms, new puzzles, new music, and conversations that shape how it ends. Now you can walk with Asep on a phone or a computer.'), items: [
    ['klub', l('Klub malam', 'The nightclub')], ['kubur', l('Alam Kubur', 'The grave')], ['mahsyar', l('Alam Mahsyar', 'Mahshar')], ['mizan', l('Alam Mizan', 'Mizan')], ['shirath', l('Shirath', 'Shirath')],
  ] }, gap(16),
  { kind: 'tim', people: [
    ['Game Director', 'Faishal Nur Haidar Afif'], ['Developer', 'Abdul Rahman Q.S.'], ['Developer', 'Ganza Wajendra Ekasakti'],
    ['Asset Manager', 'Muhammad Farid R.A.'], ['Public Relations', 'Chealseawanda Aninditya Izzalfa'],
  ] }, gap(16),
  { kind: 'besar', text: l('Asep hanya tokoh fiktif. Tapi perjalanan pulangnya akan dilalui semua orang.', 'Asep is only a character. But his journey home is one that everyone will take.') }, gap(3),
  { kind: 'teks', text: l('Kalau setelah ini kamu jadi ingin menelepon ibumu, minta maaf ke seorang teman, atau memulai lagi kebaikan yang sempat tertinggal, berarti game ini sudah sampai ke tujuannya.', 'If this makes you want to call your mother, say sorry to a friend, or pick up a good habit you left behind, then this game has done what it was made for.') }, gap(16),
  { kind: 'teks', text: l('Terima kasih sudah berjalan bersama Asep.', 'Thank you for walking with Asep.') },
  { kind: 'besar', text: l('Masih ada waktu.', 'There is still time.') }, gap(40),
];
