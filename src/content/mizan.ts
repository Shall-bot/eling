import type { L } from '../core/i18n';
import type { Deed } from '../core/store';
import type { Say } from './club';
import { PAGES, leaves } from './hisab';

// BELUM DITINJAU. Dasarnya: timbangan yang adil sampai seberat biji sawi (Al-Anbiya 47), berat dan ringannya timbangan (Al-A'raf 8-9, Al-Qari'ah 6-9),
// akhlak baik paling berat (Tirmidzi 2002), yang seimbang di A'raf (tafsir Al-A'raf 46). Semua ucapannya karangan sendiri.
const l = (id: string, en: string): L => ({ id, en });
const n = (id: string, en: string): Say => ({ text: l(id, en) });
const a = (id: string, en: string): Say => ({ who: 'asep', text: l(id, en) });

/** Satu amal yang ditimbang. `weight` 0 = hampir tidak berbobot. `key` null = dosa orang lain yang pindah ke Asep. */
export interface Load { key: string | null; good: boolean; weight: number }
export type Verdict = 'good' | 'even' | 'bad';

/**
 * Amal dari kejadian yang benar-benar dimainkan. Bobotnya sama dengan wujud amal di kubur: perbuatan 2 (berusaha 1), sikap dan percakapan klub 1.
 * Kebaikan yang diambil para penagih di Hisab tidak ada lagi (yang paling ringan dulu, soal Ibu tidak pernah), dan dosa mereka ikut ditimbang.
 */
export function loads(deeds: Record<string, Deed>, lost: number, burden: number): { items: Load[]; gone: number } {
  let items: Load[] = leaves(deeds).map((key) => {
    const id = PAGES[key]!.deed, deed = deeds[id]!, manner = deeds[`${id}-sikap`];
    const sum = id.startsWith('klub-') ? (deed === 'bad' ? -1 : 1) : { good: 2, tried: 1, bad: -2 }[deed] + (manner ? (manner === 'bad' ? -1 : 1) : 0);
    return { key, good: deed !== 'bad', weight: Math.abs(sum) };
  });
  const taken = items.filter((i) => i.good && i.key !== 'ibu').sort((p, q) => p.weight - q.weight).slice(0, lost);
  items = items.filter((i) => !taken.includes(i));
  const mum = items.filter((i) => i.key === 'ibu');
  items = [...items.filter((i) => i.key !== 'ibu'), ...Array.from({ length: burden }, () => ({ key: null, good: false, weight: 1 })), ...mum];
  return { items, gone: taken.length };
}
/** Gambar bola di bola.png: makin berat makin besar, emas untuk yang baik dan gelap untuk yang buruk. */
export const ball = (it: Load): number => (it.good ? 0 : 3) + (it.weight >= 2 ? 0 : it.weight === 1 ? 1 : 2);
export function verdict(items: Load[]): Verdict {
  const sum = items.reduce((k, i) => k + (i.good ? i.weight : -i.weight), 0);
  return sum > 0 ? 'good' : sum < 0 ? 'bad' : 'even';
}

export const WEIGH = l('Timbang', 'Weigh');
/** Lantai timbangan di lorong. Teka-tekinya karangan sendiri, tanpa makna agama. */
export const MAZE = {
  mission: l('Dorong balok ke tombol sewarna', 'Push blocks onto the matching buttons'),
  redo: l('Ulangi', 'Start over'),
  light: l('Nggak mempan. Gue kurang berat.', 'Nothing. I’m not heavy enough.'),
  stuck: l('Mentok nih. Ulangi aja.', 'I’m stuck. Better start over.'),
};
export const MISSION = l('Jalan ke timbangan', 'Walk to the scale');
export const INTRO: Say[] = [n('Semua yang pernah Asep perbuat ikut berjalan bersamanya.', 'Everything Asep ever did walks with him.')];
export const HUGE: Say[] = [a('Gede banget... Tadi cuma soal beratnya batu. Sekarang beratnya amal gue?', 'It’s huge... Back there it was the weight of stones. Now it’s the weight of my deeds?')];

/** Kalimat untuk amal yang paling berat dan amal soal Ibu: baik, lalu buruk. */
export const LIFT: Record<string, [Say, Say]> = {
  teman: [n('Tenggang waktu untuk teman yang sedang seret.', 'More time for a friend who was short of money.'), n('Seorang teman yang dibuat malu di depan orang.', 'A friend shamed in front of others.')],
  bartender: [n('Jawaban yang ramah untuk seorang bartender.', 'A kind answer to a bartender.'), n('Bentakan untuk orang yang cuma bertanya.', 'Harsh words for someone who only asked.')],
  sunyi: [n('Telinga untuk orang yang kepalanya berisik.', 'An ear for someone with a noisy head.'), n('Orang yang butuh cerita, dan disuruh minggir.', 'Someone who needed to talk, and was told to move.')],
  pulang: [n('Ojek untuk seorang ayah yang ditunggu anaknya.', 'A ride home for a father whose child was waiting.'), n('Satu gelas lagi untuk orang yang sudah mau pulang.', 'One more glass for a man about to go home.')],
  telepon: [n('Telepon dari seorang ibu, yang akhirnya diangkat.', 'A mother’s call, answered at last.'), n('Telepon dari seorang ibu, dan sebuah tawa.', 'A mother’s call, and a laugh.')],
  pucat: [n('Terima kasih untuk orang yang mencemaskannya.', 'Thanks to someone who worried about him.'), n('Orang yang cemas, dan dibalas ketus.', 'Someone who worried, and was snapped at.')],
  tetangga: [n('Satu sore yang diberikan untuk seorang kakek.', 'One afternoon given to an old man.'), n('Seorang kakek yang menunggu sampai gelap.', 'An old man who waited until dark.')],
  anak: [n('Langkah yang berhenti untuk seorang anak di tengah hujan.', 'Footsteps that stopped for a boy in the rain.'), n('Seorang anak di kaca spion, masih kehujanan.', 'A boy in the mirror, still in the rain.')],
  bos: [n('Satu pengakuan jujur yang memotong gajinya.', 'One honest confession that cost him his pay.'), n('Uang yang ditutupi, dan gaji orang lain yang dipotong.', 'Money covered up, and another man’s pay cut.')],
  ibu: [n('Malam saat ia menjaga Ibu.', 'The night he looked after Mum.'), n('Tiga panggilan dari Ibu, yang tidak diangkat.', 'Three calls from Mum, never answered.')],
};
export const HIDE = { ask: n('Satu yang gelap tertinggal di dekat tangan Asep.', 'A dark one lingers near Asep’s hand.'), go: l('Biarin naik', 'Let it go up'), jab: l('Selipin di balik baju', 'Hide it under the shirt'),
  back: [n('Bola itu keluar sendiri, lalu naik ke piringannya.', 'It slips out by itself and rises to its pan.'), a('...Ya udah. Iya, iya.', '...Fine. All right.')] };
export const MUM = n('Tinggal satu.', 'Only one is left.');

export const RESULT: Record<Verdict, Say[]> = {
  good: [n('Yang terang lebih berat.', 'The bright side is heavier.'), a('Turun... yang terang yang turun!', 'It’s going down... the bright one!'), a('Alhamdulillah... Ya Allah, alhamdulillah.', 'Praise God... O Allah, praise be to You.')],
  even: [n('Kedua piringan berhenti sejajar.', 'The two pans come to rest, level.'), a('Seri? Terus... gue gimana?', 'A draw? Then... what about me?'), n('Kebaikannya tidak cukup, keburukannya juga tidak menang. Yang bisa ia harapkan tinggal rahmat Allah.', 'His good was not enough, and his wrongs did not win. All he can hope for now is the mercy of Allah.')],
  bad: [n('Yang gelap lebih berat.', 'The dark side is heavier.'), a('Tunggu... pasti ada yang ketinggalan. Cari lagi, dong!', 'Wait... something must be missing. Look again!'), n('Tidak ada yang tertinggal, walau seberat biji sawi.', 'Nothing was left out, not even the weight of a mustard seed.'), a('...Ya Allah.', '...O Allah.'), n('Asep masih punya satu harapan: rahmat Allah lebih luas dari semua kesalahannya.', 'Asep has one hope left: the mercy of Allah is wider than all his wrongs.')],
};
/** Kitabnya rapi, tetapi timbangannya kalah: kebaikannya berkurang karena diambil orang yang ia sakiti (Muslim 2581, orang yang bangkrut). Menggantikan "Tidak ada yang tertinggal". */
export const SPENT: Say[] = [
  a('Kitab gue kan rapi. Kok bisa kalah?', 'But my book was clean. How can it lose?'),
  n('Kitabnya memang rapi. Tapi kebaikannya sudah dipakai membayar orang-orang yang pernah ia sakiti.', 'His book was clean. But his good deeds went to repay the people he had hurt.'),
];
export const resultFor = (v: Verdict, spent: boolean): Say[] => (v === 'bad' && spent ? [...RESULT.bad.slice(0, 2), ...SPENT, ...RESULT.bad.slice(3)] : RESULT[v]);
