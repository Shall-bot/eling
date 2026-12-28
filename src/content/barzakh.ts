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
export const NARROW: Say[] = [
  n('Kuburnya menyempit. Gelap makin merapat.', 'His grave narrows. The darkness closes in.'),
  s('asep', 'Tunggu! Gue belum siap! Kasih gue waktu lagi!', 'Wait! I wasn’t ready! Give me more time!'),
];
export const B = {
  goOut: l('Gerak! Coba keluar dari tempat ini', 'Move! Try to get out of this place'),
};
