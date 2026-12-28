import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });

/** Isinya permintaan user; tampil sebelum bermain dan setelah kredit. */
export const DISCLAIMER = {
  title: l('Disclaimer', 'Disclaimer'),
  text: [
    l('Game ini dibuat hanya untuk edukasi.', 'This game was made for educational purposes only.'),
    l('Semua karakternya fiktif. Gambaran di dalamnya hanya ilustrasi, dan tidak menggambarkan kondisi yang sebenarnya.', 'All characters are fictional. What it shows is only an illustration and does not depict the actual reality.'),
  ],
};
