import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });
export type Who = 'asep' | 'taurat' | 'injil' | 'zabur' | 'quran' | 'teman' | 'bartender' | 'tamu1' | 'tamu3' | 'tamu5' | 'tamu6' | 'munkar' | 'nakir' | 'amal' | 'rapi' | 'kumal' | 'kakek' | 'anak' | 'bos' | 'ibu' | 'ihram' | 'sujud' | 'uang' | 'mushaf' | 'doa' | 'peminum' | 'hp' | 'makanan' | 'tengkar1' | 'tengkar2' | 'joget' | 'judi' | 'setang' | 'selfie' | 'saksi' | 'ujang' | 'suster';
/** Tanpa pembicara berarti narasi. */
export interface Say { who?: Who; text: L }
const s = (who: Who, id: string, en: string): Say => ({ who, text: l(id, en) });
const n = (id: string, en: string): Say => ({ text: l(id, en) });

export const INTRO: Say[] = [
  s('asep', 'Hai, kenalin, nama gue Asep Spikoe. Orang-orang manggil gue KING OF PARTY.', 'Hi, I’m Asep Spikoe. People call me the KING OF PARTY.'),
  s('asep', 'Kerja di startup, bosnya toxic. Gajinya sih dua digit, tapi mental gue yang jadi korban.', 'I work at a start-up with a toxic boss. Great salary, but my mental health pays for it.'),
  s('asep', 'Makanya tiap malam gue ke sini.', 'That’s why I’m here every night.'),
];
export const FRIEND: Say[] = [
  s('teman', 'Sep! Akhirnya datang juga. Malam masih panjang!', 'Sep! You made it. The night is still young!'),
  s('asep', 'Sori, telat. Malam ini gue yang traktir, deh.', 'Sorry I’m late. Tonight’s on me.'),
  s('teman', 'Nah, gitu dong! Pesan di bar dulu, gih.', 'That’s what I like to hear! Go order at the bar.'),
];
export const BAR: Say[] = [
  s('bartender', 'Seperti biasa, Mas Asep?', 'The usual, Asep?'),
  s('asep', 'Seperti biasa. Jangan pelit-pelit.', 'The usual. Don’t be stingy.'),
];
export const DRINK: Say[] = [
  s('asep', 'Kok... dada gue nggak enak, ya?', 'Why... does my chest feel strange?'),
];
export const FALL: Say[] = [s('teman', 'Sep? Lo kenapa? SEP!!', 'Sep? What’s wrong? SEP!!')];
export const STOPPED: Say[] = [n('Lalu, jantung itu berhenti.', 'And then, that heart stopped.')];

/** Sikap Asep semasa hidup. Pilihannya dicatat diam-diam sebagai pahala atau dosa. Percakapan wajib selalu terjadi di alur cerita; yang opsional baru dihitung kalau pemain mengajak orangnya bicara. */
export interface Manner { id: string; optional?: true; ask: Say; good: L; bad: L; afterGood: Say; afterBad: Say }
export const MANNERS: Partial<Record<Who, Manner>> = {
  teman: { id: 'klub-utang', ask: s('teman', 'Eh, soal utang gue minggu lalu... boleh mundur lagi, nggak?', 'Hey, about the money I owe you... can it wait a bit longer?'),
    good: l('Santai. Bayar kalau udah ada.', 'No rush. Pay me when you can.'), bad: l('Utang mulu lo. Nggak malu?', 'Always in debt. Have you no shame?'),
    afterGood: s('teman', 'Makasih, Sep. Lagi seret banget, sumpah.', 'Thanks, Sep. Money’s really tight right now.'), afterBad: s('teman', 'Hehe... iya, iya. Jangan keras-keras, dong.', 'Haha... okay, okay. Not so loud.') },
  bartender: { id: 'klub-bartender', ask: s('bartender', 'Nggak capek, Mas, tiap malam begini?', 'Don’t you get tired, every single night?'),
    good: l('Capek, Mas. Makasih udah nanya.', 'I do. Thanks for asking.'), bad: l('Tugas lo nuang, bukan nanya-nanya!', 'You’re paid to pour, not to ask!'),
    afterGood: s('bartender', 'Sama-sama. Kalau butuh teman cerita, saya di sini.', 'Any time. If you need someone to talk to, I’m here.'), afterBad: s('bartender', '...Maaf, Mas.', '...Sorry, sir.') },
  tamu1: { id: 'klub-sunyi', optional: true, ask: s('tamu1', 'Berisik, ya? Justru enak. Isi kepala sendiri jadi nggak kedengaran.', 'Loud, right? That’s the point. You can’t hear your own thoughts.'),
    good: l('Kalau mau cerita, gue dengerin.', 'If you want to talk, I’m listening.'), bad: l('Curhat kok di klub. Geser, dong.', 'Wrong place to open up. Move over.'),
    afterGood: s('tamu1', 'Serius? ...Makasih. Udah lama nggak ada yang nanya.', 'Really? ...Thanks. No one’s asked in a long time.'), afterBad: s('tamu1', '...Iya. Sori.', '...Right. Sorry.') },
  tamu3: { id: 'klub-pulang', optional: true, ask: s('tamu3', 'Bentar lagi pulang, deh. Dari jam sepuluh gue ngomong gitu.', 'I’ll head home soon. I’ve been saying that since ten.'),
    good: l('Pulang sekarang aja. Gue pesenin ojek.', 'Go home now. I’ll get you a ride.'), bad: l('Satu gelas lagi, baru sah pulang!', 'One more glass, then you can go!'),
    afterGood: s('tamu3', 'Iya, deh. Anak gue pasti nungguin.', 'Yeah, okay. My kid must be waiting up.'), afterBad: s('tamu3', 'Hehe... ya udah. Satu lagi.', 'Haha... fine. One more.') },
  tamu5: { id: 'klub-telepon', optional: true, ask: s('tamu5', 'Ibu gue nelepon dari tadi. Besok aja gue telepon balik.', 'Mum keeps calling. I’ll call her back tomorrow.'),
    good: l('Angkat sekarang aja. Siapa tahu penting.', 'Pick up now. It might matter.'), bad: l('Haha, dasar anak mami!', 'Haha, what a mummy’s boy!'),
    afterGood: s('tamu5', 'Iya, ya... Halo, Bu? Maaf, baru keangkat.', 'You’re right... Hello, Mum? Sorry I missed you.'), afterBad: s('tamu5', 'Haha... iya. Nanti aja, deh.', 'Haha... yeah. Later, then.') },
  tamu6: { id: 'klub-pucat', optional: true, ask: s('tamu6', 'Lo yang tiap malam di sini, kan? Muka lo pucat, bro.', 'You’re here every night, right? You look pale, bro.'),
    good: l('Makasih udah merhatiin, bro.', 'Thanks for looking out, bro.'), bad: l('Urus aja muka lo sendiri!', 'Mind your own face!'),
    afterGood: s('tamu6', 'Santai. Duduk dulu kalau nggak enak badan.', 'No worries. Sit down if you feel off.'), afterBad: s('tamu6', 'Dih. Cuma nanya, bro.', 'Whoa. Just asking, bro.') },
};
export const T = {
  talk: l('Bicara', 'Talk'), redo: l('Ulangi susunan', 'Reset boxes'), hint: l('Petunjuk', 'Hint'), pause: l('Jeda', 'Pause'), map: l('Peta: posisi Asep dan orang yang harus ditemui', 'Map: Asep and the people to meet'), resume: l('Lanjut main', 'Resume'),
  language: l('Bahasa', 'Language'), music: l('Musik', 'Music'), sfx: l('Efek suara', 'Sound effects'),
  goFriend: l('Temui temanmu di lantai dansa', 'Meet your friend on the dance floor'), goBar: l('Pesan minuman di bar', 'Order a drink at the bar'), goBack: l('Kembali ke temanmu', 'Go back to your friend'),
  toMenu: l('Menu utama', 'Main menu'),
  word: l('Eling', 'Eling'), meaning: l('(Jawa) ingat; sadar.', '(Javanese) to remember; to be aware.'),
  failed: l('Sebagian berkas gagal dimuat. Muat ulang halaman ini.', 'Some files failed to load. Please reload this page.'),
};
