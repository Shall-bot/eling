import type { L } from '../core/i18n';
import type { Say, Who } from './club';

const l = (id: string, en: string): L => ({ id, en });
const s = (who: Who, id: string, en: string): Say => ({ who, text: l(id, en) });
const n = (id: string, en: string): Say => ({ text: l(id, en) });

export const WAKE: Say[] = [
  s('asep', 'Aaaaaa...!!!', 'Aaaaaa...!!!'),
  s('asep', 'Gue di mana? Kok sempit banget di sini...', 'Where am I? Why is it so cramped in here...'),
];
export const STUCK: Say[] = [s('asep', 'Tinggi banget. Gue nggak bisa naik. TOLOOONG!', 'It’s too high. I can’t climb out. HEEELP!')];
export const ANGELS: Say[] = [
  n('Tiba-tiba, dua sosok hitam datang mendekat.', 'Suddenly, two dark figures approach.'),
  s('asep', 'SIAPA KALIAN?! JANGAN DEKAT-DEKAT!', 'WHO ARE YOU?! STAY BACK!'),
];
export const LEAVE: Say[] = [n('Kedua sosok itu berlalu.', 'The two figures depart.')];
export const WIDE: Say[] = [
  n('Kuburnya dilapangkan, dan cahaya masuk.', 'His grave is widened, and light comes in.'),
  s('asep', 'Terang... Kok gue malah pengin nangis, ya?', 'It’s bright... So why do I feel like crying?'),
];
export const SCREAM = n('Jeritannya didengar semua yang ada di dekatnya, kecuali manusia dan jin.', 'Their screams are heard by everything nearby, except humans and jinn.');
/** Keadaan kubur sampai hari kebangkitan, diceritakan setelah Asep melihat wujud amalnya. SCREAM diiringi jeritan dari kubur lain. */
export const UNTIL: Record<'wide' | 'narrow', Say[]> = {
  wide: [n('Orang yang bisa menjawab dilapangkan dan diterangi kuburnya. Ia tidur tenang sampai Allah membangkitkannya.', 'For those who can answer, the grave is made wide and bright. They sleep in peace until Allah raises them.')],
  narrow: [n('Orang yang tidak bisa menjawab dihimpit kuburnya, lalu disiksa di sana sampai hari kebangkitan.', 'Those who cannot answer are crushed by their grave, then punished there until the day they are raised.'), SCREAM],
};
export const NARROW: Say[] = [
  n('Kuburnya menyempit. Gelap makin merapat.', 'His grave narrows. The darkness closes in.'),
  s('asep', 'Tunggu! Gue belum siap! Kasih gue waktu lagi!', 'Wait! I wasn’t ready! Give me more time!'),
];
export const B = {
  goOut: l('Gerak! Coba keluar dari tempat ini', 'Move! Try to get out of this place'),
};
