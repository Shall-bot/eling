import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });
export interface Realm { title: L; pages: L[] }
/**
 * Pembuka tiap alam, isinya mengikuti kartu di game asli. Bahasa Indonesianya terjemahan.
 * BELUM DITINJAU: isi agamanya perlu diperiksa sebelum rilis.
 */
export const REALMS: Realm[] = [
  { title: l('Yaumul Barzakh (Alam Kubur)', 'Yaumul Barzakh (the realm of the grave)'), pages: [
    l('Saat gerbang menuju akhirat terbuka. Di sini Malaikat Munkar dan Nakir menanyai setiap orang tentang Tuhan, agama, dan nabinya.',
      'When the gates to the afterlife open. Here the angels Munkar and Nakir ask each person about their Lord, their religion, and their prophet.')] },
  { title: l('Yaumul Ba’ats (Hari Kebangkitan)', 'Yaumul Ba’ats (Day of Resurrection)'), pages: [
    l('Hari dibangkitkannya manusia dari kubur, menuju kehidupan yang kekal (darul khulud) pada hari penghakiman.',
      'The day human beings are raised from the grave, on the way to eternal life (daar al-khulud) on the Day of Judgment.'),
    l('Fase ini ditandai dengan tiupan sangkakala kedua. Saat itu Allah Yang Mahakuasa membangkitkan semua manusia dari kubur, lalu mereka berbondong-bondong ke Padang Mahsyar.',
      'This phase is marked by the second blow of the trumpet. Allah, the Almighty, raises all people from the grave, and they flock to the field of Mahshar.')] },
  { title: l('Yaumul Mahsyar (Hari Berkumpul)', 'Yaumul Mahshar (Day of Assembly)'), pages: [
    l('Padang luas tanpa kehidupan, tempat semua makhluk berkumpul menunggu penghakiman. Allah mendekatkan matahari ke atas kepala, hanya berjarak satu mil, hingga keringat membanjiri Padang Mahsyar.',
      'A wide field without life, where all creatures gather to wait for judgment. Allah brings the sun just above their heads, only a mile away, until sweat floods the field of Mahshar.')] },
  { title: l('Yaumul Hisab (Hari Perhitungan)', 'Yaumul Hisab (Day of Reckoning)'), pages: [
    l('Saat amal manusia selama hidup di dunia dihitung. Sekecil apa pun, baik atau buruk, semuanya dihitung dengan adil.',
      'When the deeds of a lifetime are counted. No matter how small, good or bad, everything is counted fairly.'),
    l('Manusia tidak bisa mengelak atau berbohong tentang amalnya, karena seluruh anggota tubuh akan bersaksi.',
      'No one can deny or lie about their deeds, because every part of the body will bear witness.')] },
  { title: l('Yaumul Mizan (Hari Penimbangan)', 'Yaumul Mizan (Day of the Scales)'), pages: [
    l('Setelah dihitung dengan adil, amal ditimbang. Mana yang lebih berat: amal baik, atau amal buruk?',
      'After being counted fairly, the deeds are weighed. Which is heavier: the good, or the bad?')] },
  { title: l('Shirath (Hari Melintasi Jembatan)', 'Shirath (Day of the Bridge)'), pages: [
    l('Hari melintasi jembatan yang akan dilewati seluruh manusia, menuju tempat yang telah ditentukan Allah SWT.',
      'The day of crossing the bridge that all mankind must pass, to reach the place determined by Allah SWT.'),
    l('Shirath, jembatan yang lebih tipis dari rambut, lebih tajam dari pedang, lebih gelap dari malam, dan sangat licin.',
      'Shirath, a bridge thinner than a hair, sharper than a sword, darker than night, and very slippery.'),
    l('Keadaan orang yang melintasinya berbeda-beda, sesuai iman, amal, dan dosanya.',
      'Those who cross it fare differently, according to their faith, deeds, and sins.')] },
];
export const GO_ON = { key: l('klik untuk lanjut', 'click to continue'), touch: l('ketuk untuk lanjut', 'tap to continue'), pad: l('tekan A untuk lanjut', 'press A to continue') };
