import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });

export const S = {
  subtitle: l('Perjalanan Setelah Kematian', 'A Journey After Death'),
  start: l('Mulai', 'Start'),
  resume: l('Lanjutkan', 'Continue'),
  newGame: l('Mulai dari awal', 'New game'),
  settings: l('Pengaturan', 'Settings'),
  about: l('Tentang', 'About'),
  close: l('Tutup', 'Close'),
  sources: l('Rujukan', 'Sources'),
  loading: l('Memuat', 'Loading'),
  rotate: l('Putar HP-mu', 'Turn your phone'),
  rotateWhy: l('Eling dimainkan dengan layar mendatar.', 'Eling is played with the screen sideways.'),
  aboutText: [
    l('Asep sudah lama kehilangan arah. Setiap malam ia lari ke minuman keras, sampai suatu malam di klub langganannya, jantungnya menyerah.',
      'Asep lost his way a long time ago. Every night he ran to the bottle, until one night, at his usual club, his heart gave out.'),
    l('Saat membuka mata, ia sudah di alam kubur. Dari sana perjalanannya baru dimulai, melewati enam alam, bersama semua yang pernah ia lakukan.',
      'When he opens his eyes, he is in the grave. That is where his journey begins, through six realms, with everything he has ever done beside him.'),
  ],
  ownNote: l('Catatan', 'Note'),
} as const;

export const CREDITS = 'F. Afif · A. Salim · G. Ekasakti · M. Alqodr · C. Izzalfa';
