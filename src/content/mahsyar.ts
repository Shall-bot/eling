import type { L } from '../core/i18n';
import type { Flow } from '../game/arus';
import type { Light } from '../game/beam';
import type { Kind } from '../ui/gt';
import type { Say, Who } from './club';

const l = (id: string, en: string): L => ({ id, en });
const s = (who: Who, id: string, en: string): Say => ({ who, text: l(id, en) });
const n = (id: string, en: string): Say => ({ text: l(id, en) });

/**
 * Naskah dan teka-teki alam Mahsyar. BELUM DITINJAU oleh user.
 * Yang berdasar: matahari sejarak satu mil dan keringat sesuai amal (Muslim 2864), tiap umat dipanggil kepada kitabnya (Al-Jatsiyah 28), dikenali dari bekas wudu (Bukhari 136).
 * Arus manusia, pijakan batu, pantulan cahaya, dan semua percakapannya adalah karangan.
 */
type Form = 'rapi' | 'kumal';
export const M = {
  redo: l('Ulangi', 'Restart'), turn: l('Putar', 'Turn'),
};

/* ---- 1. Arus manusia ---- */
/** Dicari oleh tools/cari_mahsyar.ts: jalan terpendeknya sebelas arus, dan dari tanah lapang mana pun tujuannya tetap bisa dicapai. */
export const FLOW: Flow = {
  cols: 5, rows: 4, start: '0,3', goal: '4,0',
  out: { '0,0': 'R', '0,1': 'URD', '1,0': 'R', '1,1': 'UD', '2,0': 'RD', '3,0': 'RD', '4,1': 'UL', '2,1': 'LD', '3,1': 'L', '3,2': 'UL', '1,2': 'L', '0,2': 'D', '2,2': 'L', '1,3': 'UR', '2,3': 'UR', '4,2': 'L', '3,3': 'UR', '4,3': 'U', '0,3': 'R' },
};
/** Yang kedua lebih lebar: empat belas arus, dan sembilan kali harus memilih. */
export const FLOW2: Flow = {
  cols: 6, rows: 4, start: '0,0', goal: '5,3',
  out: { '0,0': 'D', '1,0': 'L', '2,0': 'L', '3,0': 'LR', '4,0': 'R', '5,0': 'D', '0,1': 'D', '1,1': 'LR', '2,1': 'UR', '3,1': 'UD', '4,1': 'ULD', '5,1': 'L', '0,2': 'RD', '1,2': 'UD', '2,2': 'UL', '3,2': 'L', '4,2': 'LRD', '5,2': 'UD', '0,3': 'R', '1,3': 'R', '2,3': 'R', '3,3': 'U', '4,3': 'L' },
};
export const CROWD = {
  mission: l('Ikuti arus sampai ke seberang', 'Ride the crowd to the other side'),
  open: [
    n('Matahari didekatkan. Jaraknya tinggal satu mil.', 'The sun is brought close. It is only a mile away.'),
    s('asep', 'Panas banget... Orangnya nggak ada habisnya.', 'It’s so hot... The people just never end.'),
    n('Semua orang mencari golongannya masing-masing.', 'Everyone is looking for their own people.'),
    s('asep', 'Golongan gue yang mana? Arusnya juga kuat banget, nggak bisa dilawan.', 'Which one is mine? And this crowd is too strong to push against.'),
  ],
  /** Level kedua langsung dimainkan, tanpa penjelasan lagi. */
  again: [s('asep', 'Yah... di depan masih ada arus lagi.', 'Oh no... there’s another crowd ahead.')],
  against: l('Nggak bisa lawan arus.', 'I can’t go against the crowd.'),
  back: l('Lho... balik ke sini lagi.', 'Wait... I’m back here again.'),
  half: [s('asep', 'Huh... lewat satu.', 'Phew... one down.')],
  done: [s('asep', 'Huh... akhirnya lepas dari arus.', 'Phew... out of the crowd at last.')],
};

/* ---- 2. Genangan keringat ---- */
/** Batunya menggelinding sampai tertahan; yang jatuh ke genangan jadi pijakan. Yang pertama perlu tiga dorongan, yang kedua tujuh. */
export const POOLS = {
  lower: ['....................', '~~~~~~~~~~~~~~~~~~~~', '....................', '.......#.###..##....', '..........#.#.#.#...', '......#....o...o..#.', '#...............##..', '....................'],
  upper: ['....................', '~~~~~~~~~~~~~~~~~~~~', '~~~~~~~~~~~~~~~~~~~~', '....................', '#..o..........#.....', '#......#..#.........', '..##.#..#......#.##.', '.......##o..#.##...o', '.#..#.....#o..#.....', '.#....###...#.......'],
};
export const SWEAT = {
  mission: l('Jadikan batu sebagai pijakan', 'Turn the rocks into stepping stones'),
  open: [n('Matahari makin dekat. Keringat menggenang, sesuai amal masing-masing.', 'The sun comes closer. Sweat pools around everyone, according to their deeds.')],
  depth: {
    rapi: [s('asep', 'Punya gue cuma semata kaki. Tapi yang di depan itu dalam banget.', 'Mine only reaches my ankles. But the one ahead looks really deep.')],
    kumal: [s('asep', 'Punya gue udah sepinggang... Dan yang di depan itu lebih dalam lagi.', 'Mine is up to my waist... And the one ahead is even deeper.')],
  } satisfies Record<Form, Say[]>,
  idea: [s('asep', 'Batu-batu itu... kayaknya bisa jadi pijakan.', 'Those rocks... maybe I can step on them.')],
  roll: l('Batunya menggelinding terus sampai ketahan.', 'The rocks keep rolling until something stops them.'),
  stuck: l('Kayaknya mentok. Coba ulangi dari awal.', 'I think it’s stuck. Better start over.'),
  second: l('Satu genangan lagi. Lebih lebar.', 'One more pool. A wider one.'),
  done: [s('asep', 'Lewat juga. Kaki gue udah nggak kerasa.', 'Made it. I can’t feel my feet anymore.')],
};

/* ---- 3. Sinar matahari ---- */
/** Geode berbaris 3 x 3, permata di antaranya; sinarnya masuk dari kiri tengah dan keluar di kanan bawah. Mula-mula sinarnya salah jalan lewat bawah dan keluar dari susunannya. */
export const LIGHT: Light = { from: 2, to: 4, map: ['.a.o.b...a.', '...........', '.c...c.o.b.', '...........', '.b...c...d.'] };
/** Yang kedua: 4 x 4 dengan batu penghalang, dan hanya satu jalur sinar yang mengenai semua permatanya. */
export const LIGHT2: Light = { from: 2, to: 4, map: ['.#...b.o.b...c.', '.....o.........', '.b...b...b...c.', '...............', '.d.o.c...d...d.', '...............', '.c...c.o.d.....'] };
export const BEAM = {
  mission: l('Nyalakan semua permata dengan sinar matahari', 'Light every gem with the sunlight'),
  way: l('Lewati jalan yang terbuka', 'Take the path that opened'),
  open: [
    n('Matahari terasa tepat di atas kepala.', 'The sun feels as if it is right overhead.'),
    s('asep', 'Silau... di depan orangnya rapat banget.', 'So bright... and the people ahead are packed tight.'),
  ],
  /** Diucapkan saat kamera berada di permata pertama, lalu di jalan yang tertutup. */
  start: [n('Sinar matahari jatuh ke permata itu. Batu yang terbelah memantulkannya ke arah bukaannya, dan bisa diputar.', 'Sunlight falls on that gem. The split stones reflect it out through their open side, and they can be turned.')],
  goal: [
    n('Kalau semua permata menyala sampai ke seberang, jalannya terbuka.', 'Once every gem is lit, all the way across, the path opens.'),
    s('asep', 'Pasti minggir, sih. Silau.', 'They’ll move, all right. It’s blinding.'),
  ],
  done: [
    n('Sinarnya sampai ke seberang. Orang-orang menepi karena silau.', 'The light reaches the other side. Dazzled, people step aside.'),
    s('asep', 'Permisi... makasih, ya.', 'Excuse me... thank you.'),
  ],
  /** Level kedua langsung dimainkan, tanpa penjelasan lagi. */
  again: [s('asep', 'Rapat lagi... Batunya juga tambah banyak.', 'Packed again... And there are more stones.')],
  last: [
    n('Orang-orang menepi lagi.', 'People step aside once more.'),
    s('asep', 'Silaunya nyampe ke mata gue juga.', 'It’s blinding me too.'),
  ],
};

/* ---- 4. Golongan ---- */
export type Book = 'taurat' | 'injil' | 'zabur' | 'quran';
export const NAMES: Record<Book, L> = { taurat: l('Taurat', 'Torah'), injil: l('Injil', 'Gospel'), zabur: l('Zabur', 'Psalms'), quran: l('Al-Qur’an', 'Qur’an') };
/** Tiap pertanyaan punya jawabannya sendiri. `bye` = kalimat penutup biasa, dan setelah disinisi. */
export interface Host { open: Say; asks: [L, Say[], Kind][]; leave: L; bye: [Say, Say] }
export const HOSTS: Record<Exclude<Book, 'quran'>, Host> = {
  taurat: {
    open: s('taurat', 'Kamu seperti sedang mencari seseorang, Nak.', 'You look like you are searching for someone, child.'),
    asks: [
      [l('Ini rombongan siapa?', 'Whose group is this?'), [s('taurat', 'Kami berkumpul bersama Taurat.', 'We are gathered with the Torah.'), s('taurat', 'Hari ini tiap umat dipanggil kepada kitabnya. Kitabmu yang mana?', 'Today every people is called to its book. Which one is yours?')], 'netral'],
      [l('Udah lama nunggu di sini?', 'Been waiting long?'), [s('taurat', 'Entah berapa lama. Hari ini rasanya tidak habis-habis.', 'I cannot tell. This day feels like it never ends.')], 'netral'],
      [l('Di sini ada AC, nggak?', 'Any air conditioning around here?'), [s('taurat', 'Kalau ada, sudah kami nyalakan dari tadi.', 'If there were, we would have turned it on long ago.')], 'tengil'],
    ],
    leave: l('Makasih. Gue lanjut nyari, ya.', 'Thanks. I’ll keep looking.'),
    bye: [s('taurat', 'Semoga lekas ketemu rombonganmu.', 'May you find your people soon.'), s('taurat', 'Masih sempat bercanda. Hati-hati di jalan, Nak.', 'Still joking, are you. Go safely, child.')],
  },
  injil: {
    open: s('injil', 'Mari berteduh dulu... ah, tidak ada teduhnya, ya.', 'Come, rest in the shade... ah, there is no shade.'),
    asks: [
      [l('Ini rombongan siapa?', 'Whose group is this?'), [s('injil', 'Kami bersama Injil. Yang kamu cari sepertinya bukan di sini.', 'We are with the Gospel. I think the one you seek is not here.'), s('injil', 'Terus saja. Nanti kamu pasti mengenalinya.', 'Keep going. You will know it when you see it.')], 'netral'],
      [l('Kalian nggak capek berdiri?', 'Aren’t you tired of standing?'), [s('injil', 'Capek. Tapi hari ini tidak ada yang sanggup duduk tenang.', 'We are. But no one can sit at ease today.')], 'baik'],
      [l('Ada yang jual es teh?', 'Anyone selling iced tea?'), [s('injil', 'Aduh, jangan disebut. Kami juga haus.', 'Oh, don’t mention it. We are thirsty too.')], 'tengil'],
    ],
    leave: l('Gue jalan lagi, ya.', 'I’ll keep walking.'),
    bye: [s('injil', 'Jalan pelan-pelan saja. Panasnya sama di mana-mana.', 'Walk slowly. The heat is the same everywhere.'), s('injil', 'Kalau ketemu es tehnya, ingat kami, ya.', 'If you do find that iced tea, remember us.')],
  },
  zabur: {
    open: s('zabur', 'Kamu menembus kerumunan itu sendirian? Jauh sekali.', 'You came through that crowd on your own? That is far.'),
    asks: [
      [l('Ini rombongan siapa?', 'Whose group is this?'), [s('zabur', 'Kami bersama Zabur.', 'We are with the Psalms.'), s('zabur', 'Coba cari kitab yang dulu sering dibacakan untukmu.', 'Look for the book that used to be read to you.')], 'netral'],
      [l('Kalian takut juga?', 'Are you afraid too?'), [s('zabur', 'Semua takut hari ini. Karena itu kami saling diam.', 'Everyone is afraid today. That is why we are quiet.')], 'netral'],
      [l('Nomor antreannya ambil di mana?', 'Where do I get a queue number?'), [s('zabur', 'Tidak ada nomornya. Dan tidak ada yang bisa menyerobot.', 'There are no numbers. And no one can jump the queue.')], 'tengil'],
    ],
    leave: l('Oke, gue cari dulu.', 'Okay, I’ll go and look.'),
    bye: [s('zabur', 'Rombonganmu tidak jauh lagi.', 'Your people are not far now.'), s('zabur', 'Yang suka menyerobot biasanya yang bertanya begitu.', 'Those who ask that are usually the ones who cut in line.')],
  },
};
export const GROUP = {
  mission: l('Cari golonganmu', 'Find your people'),
  open: [
    n('Padang itu terbuka. Tiap umat berkumpul bersama kitabnya.', 'The plain opens up. Every people gathers with its book.'),
    s('asep', 'Rame banget. Rombongan gue yang mana?', 'So many people. Which group is mine?'),
  ],
  found: [
    s('quran', 'Asep? Sini. Ini rombonganmu.', 'Asep? Come here. These are your people.'),
    s('asep', 'Kok tahu ini gue?', 'How do you know it’s me?'),
    s('quran', 'Dari bekas wudumu. Coba lihat tanganmu.', 'From the traces of your wudu. Look at your hands.'),
  ],
  hands: {
    rapi: [n('Di tangan Asep ada cahaya. Tipis, tapi terang.', 'There is light on Asep’s hands. Thin, but clear.'), s('asep', 'Ada... padahal salat gue bolong-bolong.', 'It’s there... even though I missed so many prayers.')],
    kumal: [n('Di tangan Asep ada cahaya. Redup, hampir tidak terlihat.', 'There is light on Asep’s hands. Faint, almost invisible.'), s('asep', 'Redup banget... Cuma segini?', 'It’s so faint... Is that all?')],
  } satisfies Record<Form, Say[]>,
  mum: [
    n('Di barisan depan ada Ibu. Ia menunduk, sibuk dengan doanya.', 'Mum is in the front row. Her head is bowed, busy with her own prayer.'),
    s('asep', 'Nggak apa-apa, Bu. Asep di sini aja.', 'It’s okay, Mum. I’ll just stand here.'),
  ],
  wait: [
    s('asep', 'Terus sekarang ngapain?', 'So what now?'),
    s('quran', 'Menunggu. Sampai nama kita dipanggil.', 'We wait. Until our names are called.'),
  ],
  end: [n('Tidak ada yang bicara lagi. Semua menunggu.', 'No one speaks anymore. Everyone waits.')],
};
