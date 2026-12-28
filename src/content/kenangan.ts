import type { L } from '../core/i18n';
import type { Say, Who } from './club';

// BELUM DITINJAU: percakapan sosok amal. Dasarnya hadis al-Bara' (Ahmad 18534): amal datang dalam wujud manusia dan berkata "aku amalmu".
// Memainkan kenangan adalah kreasi cerita, bukan isi hadisnya.
const l = (id: string, en: string): L => ({ id, en });
const s = (who: Who, id: string, en: string): Say => ({ who, text: l(id, en) });
const n = (id: string, en: string): Say => ({ text: l(id, en) });

export const FIGURE: Say[] = [
  n('Lalu, seseorang datang. Wajahnya tak terlihat jelas.', 'Then someone comes. Their face is hard to make out.'),
  s('asep', 'Lo siapa? Kok... rasanya gue kenal?', 'Who are you? Why... do I feel like I know you?'),
  s('amal', 'Aku amalmu.', 'I am your deeds.'),
  s('asep', 'Amal gue? Kok samar gitu?', 'My deeds? Why are you so faint?'),
  s('amal', 'Karena kau sendiri sudah lupa. Mari, lihat lagi.', 'Because you have forgotten. Come, look again.'),
];

/** Setelah semua kenangan: sosoknya terisi menjadi wujud amal pemain. Dasarnya hadis Ahmad 18534; kalimatnya karangan sendiri. BELUM DITINJAU. */
export const RETURN: Say[] = [
  n('Kenangan itu usai. Sosok tadi masih di sini.', 'The memories are over. The figure is still here.'),
  s('asep', 'Jadi... itu semua yang gue lakuin?', 'So... that’s everything I did?'),
  s('amal', 'Sekarang, lihat aku.', 'Now, look at me.'),
];
export const FORM: Record<'rapi' | 'kumal', Say[]> = {
  rapi: [
    n('Wajahnya cerah. Pakaiannya bersih dan harum.', 'His face is bright. His clothes are clean, and he smells sweet.'),
    s('asep', 'Lo... jadi seindah ini?', 'You... turned out this beautiful?'),
    s('rapi', 'Aku amal baikmu. Kau yang menjadikanku begini.', 'I am your good deeds. You made me this way.'),
    s('asep', 'Padahal rasanya cuma hal kecil.', 'They felt like such small things.'),
    s('rapi', 'Yang kecil pun tidak hilang.', 'Even the small ones are never lost.'),
  ],
  kumal: [
    n('Wajahnya muram. Pakaiannya lusuh, dan baunya busuk.', 'His face is grim. His clothes are ragged, and he smells foul.'),
    s('asep', 'Kok... lo jadi begini?', 'Why... do you look like this?'),
    s('kumal', 'Aku amal burukmu. Kau yang menjadikanku begini.', 'I am your bad deeds. You made me this way.'),
    s('asep', 'Kasih gue kesempatan. Sekali aja. Gue perbaiki semuanya!', 'Give me a chance. Just one. I’ll fix everything!'),
    s('kumal', 'Waktunya sudah lewat.', 'That time has passed.'),
  ],
};
export const WAITING: Say[] = [n('Lalu Asep menunggu. Sampai hari kebangkitan.', 'And so Asep waits. Until the day of rising.')];

/** Tombol di dekat teman yang mengajak pergi. */
export const GO_ALONG = l('Ikut pergi', 'Leave with him');
/** Satu kenangan: pembuka, sikap awal Asep, ajakan teman, dan tiga kemungkinan akhirnya. */
export interface Tale {
  open: Say[]; ask: Say; kind: L; rude: L; afterKind: Say; afterRude: Say;
  mission: L; tempt: Say; stay: L; /** Tanggapan teman kalau Asep tinggal. */ stayed: Say; leave: L;
  /** Celetukan selagi keadaannya memburuk. */
  mutter: L[];
  good: Say[]; tried: Say[]; bad: Say[];
}

export const NEIGHBOUR: Tale = {
  open: [n('Kampung. Suatu sore, bertahun-tahun lalu.', 'The village. One afternoon, years ago.')],
  ask: s('kakek', 'Nak Asep, Kakek mau ke musala. Jalannya ketutup barang.', 'Asep, I’m going to the prayer house, but these goods block the way.'),
  kind: l('Sebentar, Kek. Saya geser dulu.', 'One moment, sir. I’ll move them.'), rude: l('Lewat jalan lain aja, Kek.', 'Just take another way.'),
  afterKind: s('kakek', 'Terima kasih, Nak. Pelan-pelan saja.', 'Thank you, son. Take your time.'),
  afterRude: s('kakek', 'Cuma ini jalannya, Nak. Kakek tunggu di sini.', 'This is the only way, son. I’ll wait here.'),
  mission: l('Buka jalan ke musala', 'Clear the way to the prayer house'),
  tempt: s('teman', 'Sep, ditungguin anak-anak! Biarin aja, nanti juga ada yang ngurus.', 'Sep, the guys are waiting! Leave it, someone else will do it.'),
  stay: l('Duluan aja. Gue beresin ini dulu.', 'Go ahead. I’ll finish this first.'), stayed: s('teman', 'Ya udah. Gue tungguin di klub.', 'Fine. I’ll be at the club.'),
  leave: l('Ya udah, cabut.', 'Fine, let’s go.'),
  mutter: [l('Kakek masih kuat menunggu, kok.', 'I can still wait, don’t worry.'), l('Langitnya mulai jingga, ya...', 'The sky is turning orange...'), l('Sebentar lagi Magrib...', 'It’s almost Maghrib...')],
  good: [s('kakek', 'Alhamdulillah. Semoga jalanmu nanti juga dilapangkan, Nak.', 'Praise God. May your own way be made wide too, son.')],
  tried: [s('kakek', 'Sudah, Nak. Kakek salat di rumah saja. Terima kasih sudah mencoba.', 'That’s enough, son. I’ll pray at home. Thank you for trying.')],
  bad: [n('Kakek itu berdiri menunggu sampai gelap.', 'The old man stood waiting until dark.')],
};

export const CHILD: Tale = {
  open: [n('Jalan pulang. Hujan turun, dan selokannya meluap.', 'The way home. It is raining, and the canal has flooded.')],
  ask: s('anak', 'Kak... korannya, Kak? Tinggal tiga.', 'Newspaper, sir? Only three left.'),
  kind: l('Simpan dulu korannya. Ayo berteduh.', 'Put them away. Let’s find shelter.'), rude: l('Minggir. Basah semua, tuh.', 'Move. You’re dripping everywhere.'),
  afterKind: s('anak', 'Ke rumah di seberang, Kak. Tapi aku nggak bisa nyeberang.', 'The house over there. But I can’t get across.'),
  afterRude: s('anak', 'Maaf, Kak... Aku cuma mau nyeberang, mau berteduh.', 'Sorry... I only want to get across, out of the rain.'),
  mission: l('Buat pijakan dari peti di selokan', 'Use the crates to bridge the canal'),
  tempt: s('teman', 'Sep, basah, nih! Ayo naik mobil gue.', 'Sep, we’re getting soaked! Get in my car.'),
  stay: l('Bentar. Kasihan anak ini.', 'Wait. I can’t leave this kid.'), stayed: s('teman', 'Ya udah. Jangan sampai masuk angin, lo.', 'Fine. Don’t catch a cold.'),
  leave: l('Yuk, buruan.', 'Yeah, hurry.'),
  mutter: [l('Dingin, Kak...', 'It’s cold...'), l('Korannya basah semua...', 'The papers are all wet...'), l('Kak... aku pusing.', 'I feel dizzy...')],
  good: [s('anak', 'Makasih, Kak! Biasanya nggak ada yang berhenti.', 'Thank you! Usually nobody stops.')],
  tried: [s('anak', 'Aku lari aja, Kak. Makasih, ya!', 'I’ll just run for it. Thanks anyway!'), n('Ia pulang memutar, basah kuyup.', 'He took the long way home, soaked through.')],
  bad: [n('Di kaca spion, anak itu masih berdiri di tengah hujan.', 'In the mirror, the boy was still standing in the rain.')],
};

export const BOSS: Tale = {
  open: [n('Kantor. Malam tutup buku.', 'The office. The night the books are closed.')],
  ask: s('bos', 'Asep! Nota berantakan begini. Susun! Uang kas harus cocok malam ini!', 'Asep! These receipts are a mess. Sort them! The cash must match tonight!'),
  kind: l('Baik, Pak. Saya rapikan.', 'Yes, sir. I’ll sort them out.'), rude: l('Iya, iya. Bawel amat.', 'Yeah, yeah. Quit nagging.'),
  afterKind: s('bos', 'Cepat. Saya tunggu di sini.', 'Quickly. I’ll be right here.'), afterRude: s('bos', 'Apa kamu bilang?! Kerjakan!', 'What did you say?! Get to work!'),
  mission: l('Kumpulkan nota yang tercecer', 'Collect the scattered receipts'),
  tempt: s('teman', 'Bilang aja notanya hilang. Cabut, yuk, klub udah buka.', 'Just say they got lost. Come on, the club’s open.'),
  stay: l('Nggak. Gue selesaiin dulu.', 'No. I’ll finish this.'), stayed: s('teman', 'Rajin amat. Ya udah, gue di luar.', 'So diligent. Fine, I’ll be outside.'),
  leave: l('Bener juga. Yuk.', 'Good point. Let’s go.'),
  mutter: [l('Lama amat, Sep!', 'What’s taking so long?!'), l('Saya hitung sampai habis kopi ini!', 'You have until I finish this coffee!'), l('Kesabaran saya hampir habis!', 'I’m running out of patience!')],
  good: [s('bos', '...Potong gajimu. Tapi baru kali ini ada yang ngaku.', '...It comes out of your pay. But you’re the first who ever owned up.')],
  tried: [s('bos', 'Nota belum beres, tapi kamu ngaku. Ya sudah. Potong gajimu.', 'The receipts aren’t done, but you owned up. Fine. It comes out of your pay.')],
  bad: [n('Besoknya, gaji Pak Ujang yang dipotong.', 'The next day, it was Mr Ujang’s pay that was cut.')],
};
/** Lima nota yang disusun menurut tanggal. Jumlahnya 1.500.000, padahal kas berkurang 2.000.000. */
export const RECEIPTS: { day: number; item: L; sum: string }[] = [
  { day: 3, item: l('Alat tulis', 'Stationery'), sum: '150.000' }, { day: 7, item: l('Listrik', 'Electricity'), sum: '600.000' },
  { day: 12, item: l('Makan rapat', 'Meeting lunch'), sum: '250.000' }, { day: 19, item: l('Internet', 'Internet'), sum: '400.000' },
  { day: 26, item: l('Kurir', 'Courier'), sum: '100.000' },
];
export const BOOKS = {
  month: l('Maret', 'March'),
  sort: l('Urutkan dari tanggal paling awal. Pilih dua nota untuk menukarnya.', 'Sort from the earliest date. Pick two receipts to swap them.'),
  desk: l('Susun nota di mejamu', 'Sort the receipts at your desk'),
  report: l('Lapor ke bos', 'Report to your boss'),
  gap: [n('Kas berkurang Rp2.000.000. Notanya cuma Rp1.500.000.', 'Rp2,000,000 left the cash box. The receipts only cover Rp1,500,000.'),
    s('asep', 'Lima ratus ribu... itu yang gue pakai ke klub Jumat lalu.', 'Five hundred thousand... that’s what I took to the club last Friday.')],
  late: s('bos', 'Cukup! Mana laporannya?!', 'Enough! Where’s my report?!'),
  ask: s('bos', 'Uangnya kurang lima ratus ribu. Siapa yang pakai?', 'We’re five hundred thousand short. Who took it?'),
  honest: l('Saya, Pak. Saya ganti.', 'I did, sir. I’ll pay it back.'), cover: l('Mungkin Pak Ujang salah catat, Pak.', 'Maybe Mr Ujang wrote it down wrong, sir.'),
  wait: s('bos', 'Mana? Notanya belum beres!', 'Well? The receipts aren’t done!'),
};

export const MOTHER: Tale = {
  open: [n('Rumah. Malam itu, batuk Ibu kambuh.', 'Home. That night, Mum’s cough came back.')],
  ask: s('ibu', 'Uhuk... Sep, kamu mau pergi lagi malam ini?', '*cough*... Sep, are you going out again tonight?'),
  kind: l('Nggak, Bu. Asep cariin obat dulu.', 'No, Mum. I’ll find your medicine.'), rude: l('Bentar doang, Bu. Ribut amat.', 'Just for a bit. Don’t make a fuss.'),
  afterKind: s('ibu', 'Di kotak di rak, Nak, tapi terkunci. Tempat kuncinya Ibu catat di kertas... jatuh entah di mana.', 'In the box on the shelf, dear, but it’s locked. I wrote down where the key is... the note fell somewhere.'),
  afterRude: s('ibu', 'Iya... Obat Ibu di kotak di rak. Tempat kuncinya Ibu catat di kertas. Uhuk...', 'All right... My medicine is in the box on the shelf. I wrote down where the key is. *cough*'),
  mission: l('Carikan obat Ibu', 'Find Mum’s medicine'),
  tempt: s('teman', 'Sep! Udah malam, nih. Jadi, nggak?', 'Sep! It’s getting late. Are you coming or not?'),
  stay: l('Nggak jadi. Ibu gue sakit.', 'I’m not. My mum is ill.'), stayed: s('teman', 'Oh... ya udah. Salam buat nyokap lo.', 'Oh... all right. Say hi to your mum.'),
  leave: l('Jadi. Yuk.', 'I am. Let’s go.'),
  mutter: [l('Uhuk... uhuk...', '*cough*... *cough*...'), l('Nggak apa-apa, Nak. Uhuk...', 'I’m all right, dear. *cough*'), l('Sep... dada Ibu sesak...', 'Sep... it’s hard to breathe...')],
  good: [s('ibu', 'Makasih, Nak. Obat Ibu sebenarnya cuma satu: kamu di rumah.', 'Thank you, dear. The only medicine I really need is you, at home.')],
  tried: [n('Obatnya tidak ketemu. Asep menemani Ibu sampai pagi.', 'The medicine was never found. Asep stayed with Mum until morning.')],
  bad: [n('Malam itu Ibu menelepon tiga kali. Tidak satu pun Asep angkat.', 'Mum called three times that night. Asep never picked up.')],
};
export const HOUSE = {
  look: l('Periksa', 'Look'),
  locked: s('asep', 'Kotak obatnya terkunci.', 'The medicine box is locked.'),
  medicine: s('asep', 'Kebuka! Ini obatnya. Tinggal air minum.', 'It’s open! Here’s the medicine. Now some water.'),
  medicineOnly: s('asep', 'Kebuka! Ini obatnya.', 'It’s open! Here’s the medicine.'),
  note: n('Tulisan Ibu: “Kunci kotak obat di dalam kendi. Biar Asep gampang nyarinya.”', 'Mum’s handwriting: “Key to the medicine box is in the clay jar. So Asep can find it.”'),
  key: s('asep', 'Dapat kuncinya!', 'Got the key!'),
  jar: n('Kendinya sudah kosong.', 'The jar is empty now.'),
  water: s('asep', 'Air putih buat minum obat.', 'Water, to take the medicine with.'),
  shelf: n('Kotak obatnya sudah terbuka.', 'The medicine box is already open.'),
  poured: n('Airnya sudah Asep bawa.', 'Asep already has the water.'),
  table: n('Gelas teh Ibu. Sudah dingin.', 'Mum’s cup of tea. It has gone cold.'),
  kitchen: n('Nasi dan sayur, masih hangat. Ada tulisan: “Buat Asep kalau pulang.”', 'Rice and vegetables, still warm. A note says: “For Asep, when he comes home.”'),
  chest: n('Baju Asep waktu kecil. Semuanya dilipat rapi.', 'Asep’s childhood clothes, all neatly folded.'),
  bench: n('Sandal Asep yang dulu putus. Sudah dijahit Ibu.', 'Asep’s old broken sandals. Mum has mended them.'),
  give: l('Antar obat dan air ke Ibu', 'Bring Mum the medicine and water'),
  needWater: s('ibu', 'Obatnya ketemu, Nak? Tolong air minumnya sekalian...', 'You found it, dear? Some water too, please...'),
};

export const K = {
  stuck: l('Kayaknya mentok. Coba ulangi susunannya.', 'I think it’s stuck. Try resetting the boxes.'),
  how: l('Yang bertanda panah itu dulu, coba.', 'Try the one with the arrow first.'),
  askRedo: l('Susun ulang dari awal', 'Reset the boxes'), goOn: l('Lanjut dorong', 'Keep pushing'),
};
