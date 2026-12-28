import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });
const mahsyar = l('Padang Mahsyar', 'Field of Mahshar'), hisab = l('Hisab', 'Hisab');
/** Nama tempat di atas peta kecil, menurut kunci adegannya. */
export const PLACES: Record<string, L> = {
  club: l('Klub', 'Club'), barzakh: l('Alam Kubur', 'The Grave'),
  tetangga: l('Kampung', 'Village'), anak: l('Jalanan', 'The Street'), bos: l('Kantor', 'Office'), ibu: l('Rumah Ibu', "Mother's House"),
  baats: l('Ba’ats', 'Ba’ats'), mahsyar1: mahsyar, mahsyar1b: mahsyar, mahsyar2: mahsyar, mahsyar3: mahsyar, mahsyar3b: mahsyar, mahsyar4: mahsyar,
  hisab1: hisab, hisab2: hisab, mizan: l('Mizan', 'Mizan'), shirath: l('Shirath', 'Shirath'),
};
