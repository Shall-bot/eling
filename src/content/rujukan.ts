import type { L } from '../core/i18n';

const l = (id: string, en: string): L => ({ id, en });
const qs = (id: string, en = id): L => l(`QS. ${id}`, `Qur’an, ${en}`);
const hr = (id: string, en = id): L => l(`HR. ${id}`, `Hadith, ${en}`);

/** Rujukan tiap alam: isi di game, lalu ayat atau hadisnya. `own` = yang dibuat untuk game ini, bukan dari ayat atau hadis. BELUM DITINJAU oleh user. */
export interface Source { realm: L; rows: [L, L][]; own: L }
export const SOURCES: Source[] = [
  { realm: l('Kubur', 'Grave'), rows: [
    [l('Ditanya tentang Tuhan, agama, dan utusan', 'Asked about the Lord, religion, and the messenger'), hr('Abu Dawud 4753')],
    [l('“Aku tidak tahu, aku ikut kata orang”', '“I do not know, I said what people said”'), hr('Bukhari 1338')],
    [l('Munkar dan Nakir', 'Munkar and Nakir'), hr('Tirmidzi 1071', 'Tirmidhi 1071')],
    [l('Yang bisa menjawab: kuburnya lapang dan terang, lalu tidur sampai dibangkitkan', 'Those who answer: a wide, bright grave, and sleep until they are raised'), hr('Tirmidzi 1071', 'Tirmidhi 1071')],
    [l('Yang tidak bisa menjawab: dihimpit kuburnya dan disiksa sampai dibangkitkan', 'Those who cannot: crushed by the grave and punished until they are raised'), hr('Tirmidzi 1071', 'Tirmidhi 1071')],
    [l('Jeritannya didengar semua kecuali manusia dan jin', 'Their screams are heard by all except humans and jinn'), hr('Bukhari 1338 dan 1374', 'Bukhari 1338 and 1374')],
    [l('Al-Qur’an sebagai petunjuk', 'The Qur’an as guidance'), qs('Al-Baqarah 185')],
    [l('Arah kiblat', 'The direction of the qibla'), qs('Al-Baqarah 144')],
  ], own: l('Pertanyaan tentang kitab dan kiblat mengikuti versi pertama game ini. Keduanya tidak disebut dalam hadis di atas.', 'The questions about the book and the qibla follow the first version of this game. The hadiths above do not mention them.') },
  { realm: l('Ba’ats', 'Ba’ats'), rows: [
    [l('Dua tiupan sangkakala', 'The two blasts of the trumpet'), qs('Az-Zumar 68')],
    [l('Hujan turun, lalu manusia dibangkitkan', 'Rain falls, then people are raised'), hr('Muslim 2955')],
    [l('Keluar dari kubur', 'Leaving the graves'), qs('Yasin 51, Al-Qamar 7', 'Ya-Sin 51, Al-Qamar 7')],
    [l('Dibangkitkan sesuai keadaan saat wafat', 'Raised in the state in which one died'), hr('Muslim 2878')],
    [l('Orang berihram bangkit sambil bertalbiyah', 'The pilgrim rises saying the talbiyah'), hr('Bukhari 1851')],
  ], own: l('Dalam HR. Bukhari 6527, manusia dibangkitkan tanpa alas kaki dan tanpa pakaian. Di game ini semua orang digambar berkain putih demi kesopanan.', 'In Bukhari 6527, people are raised barefoot and unclothed. In this game everyone is drawn in white cloth, out of modesty.') },
  { realm: l('Mahsyar', 'Mahshar'), rows: [
    [l('Matahari didekatkan sejarak satu mil', 'The sun is brought a mile away'), hr('Muslim 2864')],
    [l('Keringat menggenang sesuai amal', 'Sweat rises according to one’s deeds'), hr('Muslim 2864')],
    [l('Sibuk dengan urusan sendiri, menjauh dari ibu dan ayah', 'Busy with their own fate, fleeing mother and father'), qs('Abasa 34–37')],
    [l('Tiap umat dipanggil kepada kitabnya', 'Every people is called to its book'), qs('Al-Jatsiyah 28', 'Al-Jathiyah 28')],
    [l('Umat Nabi Muhammad ﷺ dikenali dari bekas wudunya', 'The people of the Prophet Muhammad ﷺ are known by the traces of wudu'), hr('Bukhari 136')],
  ], own: l('Arus manusia, pijakan batu, dan pantulan cahaya adalah teka-teki buatan game ini.', 'The crowd currents, stepping stones, and reflected light are puzzles made for this game.') },
  { realm: l('Hisab', 'Hisab'), rows: [
    [l('Kitab amal dibuka dan dibaca sendiri', 'The book of deeds, opened and read by oneself'), qs('Al-Isra 13–14')],
    [l('Tidak ada yang terlewat, sekecil apa pun', 'Nothing is left out, however small'), qs('Al-Kahfi 49, Az-Zalzalah 7–8', 'Al-Kahf 49, Az-Zalzalah 7–8')],
    [l('Mulut dikunci, anggota tubuh bersaksi', 'Mouths are sealed, the body bears witness'), qs('Yasin 65, Fussilat 20, An-Nur 24', 'Ya-Sin 65, Fussilat 20, An-Nur 24')],
    [l('Kitab diterima di tangan kanan', 'The book is given in the right hand'), qs('Al-Insyiqaq 7–8', 'Al-Inshiqaq 7–8')],
    [l('Yang dizalimi mengambil kebaikan orang yang menzaliminya', 'The wronged take from the good deeds of those who wronged them'), hr('Muslim 2581')],
  ], own: l('Isi lembaran kitab, cahaya saksi, dan percakapannya adalah buatan game ini.', 'The pages of the book, the witness lights, and the conversations were made for this game.') },
  { realm: l('Mizan', 'Mizan'), rows: [
    [l('Timbangan yang adil sampai seberat biji sawi', 'Scales just to the weight of a mustard seed'), qs('Al-Anbiya 47')],
    [l('Timbangan yang berat dan yang ringan', 'The heavy scale and the light one'), qs('Al-A’raf 8–9, Al-Qari’ah 6–9')],
    [l('Akhlak baik paling berat timbangannya', 'Good character weighs the most'), hr('Tirmidzi 2002', 'Tirmidhi 2002')],
    [l('Yang amalnya seimbang, di A’raf (sebagian tafsir)', 'Those whose deeds are even, on the A’raf (some commentaries)'), qs('Al-A’raf 46')],
  ], own: l('Bola amal, ukurannya, dan aula timbangan adalah buatan game ini.', 'The orbs of deeds, their sizes, and the hall of the scale were made for this game.') },
  { realm: l('Shirath', 'Shirath'), rows: [
    [l('Jembatan di atas Jahannam', 'The bridge over Jahannam'), hr('Bukhari 6573 dan 7439', 'Bukhari 6573 and 7439')],
    [l('Dilewati secepat kilat, angin, berjalan, atau jatuh', 'Crossed like lightning, like wind, at a walk, or not at all'), hr('Muslim 183 dan 195', 'Muslim 183 and 195')],
    [l('Kematian pasti menemui kita', 'Death will surely meet us'), qs('Al-Jumu’ah 8')],
  ], own: l('Bentuk jembatan, gua api, dan cahaya di ujungnya digambar untuk game ini.', 'The look of the bridge, the cave of fire, and the light at the end were drawn for this game.') },
];
