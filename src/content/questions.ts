import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });
export interface Question {
  id: 'rabb' | 'din' | 'nabi' | 'kitab' | 'kiblat';
  /** Pertanyaan dalam bahasa Arab, lalu artinya. */
  ask: string; gloss: L;
  right: L; wrong: L[];
}
const UNKNOWN = l('Hah... aku tidak tahu', 'Huh... I don’t know');

/**
 * Lima pertanyaan game asli (pilihan user). Tuhan, agama, dan nabi ada di hadis; ketiganya menentukan kubur lapang atau sempit.
 * Kitab dan kiblat tidak disebut di hadis yang sudah dibaca, jadi hanya menambah pahala. Rujukan: SOURCES di rujukan.ts.
 * BELUM DITINJAU oleh user.
 */
export const DECIDING: readonly Question['id'][] = ['rabb', 'din', 'nabi'];
export const QUESTIONS: Question[] = [
  { id: 'rabb', ask: 'Man Rabbuka?', gloss: l('Siapa Tuhanmu?', 'Who is your Lord?'),
    right: l('Allah', 'Allah'), wrong: [l('Harta dan jabatanku', 'My money and my job'), UNKNOWN] },
  { id: 'din', ask: 'Ma Diinuka?', gloss: l('Apa agamamu?', 'What is your religion?'),
    right: l('Islam', 'Islam'), wrong: [l('Aku cuma ikut kata orang', 'I just went along with people'), UNKNOWN] },
  { id: 'nabi', ask: 'Man Nabiyyuka?', gloss: l('Siapa nabimu?', 'Who is your prophet?'),
    right: l('Nabi Muhammad ﷺ', 'Prophet Muhammad ﷺ'), wrong: [l('Aku cuma pernah dengar namanya', 'I only heard the name once'), UNKNOWN] },
  { id: 'kitab', ask: 'Ma Kitabuka?', gloss: l('Apa kitabmu?', 'What is your book?'),
    right: l('Al-Qur’an', 'The Qur’an'), wrong: [l('Aku belum sempat membacanya', 'I never got around to reading it'), UNKNOWN] },
  { id: 'kiblat', ask: 'Aina Qiblatuka?', gloss: l('Di mana kiblatmu?', 'Where is your qibla?'),
    right: l('Ka’bah', 'The Ka’bah'), wrong: [l('Ke mana pun karierku pergi', 'Wherever my career goes'), UNKNOWN] },
];
