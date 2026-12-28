import type { L } from '../core/i18n';
import type { Deed } from '../core/store';
import type { Kind } from '../ui/gt';
import type { Say, Who } from './club';

const l = (id: string, en: string): L => ({ id, en });
const s = (who: Who, id: string, en: string): Say => ({ who, text: l(id, en) });
const n = (id: string, en: string): Say => ({ text: l(id, en) });

/**
 * Naskah alam Ba'ats. BELUM DITINJAU oleh user.
 * Yang berdasar: hujan dan tumbuh (Muslim 2955), tiupan (Yasin 51), keadaan terakhir (Muslim 2878), orang berihram (Bukhari 1851), sibuk sendiri (Abasa 34-37).
 * Orang lainnya di SOULS, sebab meninggalnya, teman, dan semua ucapannya adalah karangan.
 */
/** Dua tiupan (Az-Zumar 68). Di antara keduanya hujan turun dan manusia tumbuh (Muslim 2955). Semuanya tampil sendiri mengikuti bunyinya. */
export const FIRST: Say[] = [n('Tiupan pertama. Semua yang hidup mati, kecuali yang Allah kehendaki.', 'The first blast. Everything alive dies, except whom Allah wills.')];
export const BETWEEN: Say[] = [n('Lalu hujan turun, dan manusia dibangkitkan kembali.', 'Then rain falls, and people are brought back to life.')];
export const SECOND: Say[] = [n('Tiupan kedua. Semua keluar dari kuburnya.', 'The second blast. Everyone leaves their grave.')];
export const RISEN: Say[] = [
  s('asep', 'Akh... dada gue. Masih sakit, kayak malam itu.', 'Agh... my chest. It still hurts, like that night.'),
];
/** Tampil sendiri selagi kamera menyorot tiga orang. */
export const TOLD: Say[] = [
  n('Setiap orang dibangkitkan sesuai keadaan terakhirnya.', 'Everyone is raised in the state in which they died.'),
  n('Yang berbuat baik bangkit dengan kebaikannya, yang berbuat buruk dengan keburukannya.', 'Those doing good rise with their good, those doing wrong with their wrong.'),
];
export const WONDER: Say[] = [s('asep', 'Mereka semua... meninggalnya kenapa?', 'All of them... how did they die?')];
/** Berapa orang yang perlu ditanya; siapa saja boleh. */
export const NEED = 3;
export const mission = (done: number): L => l(`Tanya kenapa mereka meninggal (${done}/${NEED})`, `Ask how they died (${done}/${NEED})`);
export const LIGHT = l('Ikuti arah cahaya', 'Follow the light');

export type Soul = 'ihram' | 'sujud' | 'mushaf' | 'doa' | 'makanan' | 'uang' | 'peminum' | 'hp' | 'joget' | 'judi' | 'setang' | 'selfie' | 'tengkar1' | 'tengkar2';
/** `open` = sapaannya. Tiap pilihan berisi jawaban orangnya lalu tanggapannya: `died` untuk "Meninggalnya kenapa?", `more` = pertanyaan lanjutannya, `snark` = celetukan sinis Asep (tidak dicatat sebagai amal; pada orang yang beribadah, sasarannya Asep sendiri). `bye` = kata penutup orangnya saat Asep pamit: biasa, atau setelah disinisin. `end` = kejadian setelah pemain tahu sebabnya. */
export interface Tale { open: Say[]; died: Say[]; more: [L, Say[], Kind]; snark: [L, Say[]]; bye: [Say, Say]; end?: Say[] }
const quarrel: Tale = {
  open: [s('tengkar1', 'Kamu yang salah duluan!', 'You started it!'), s('tengkar2', 'Kamu!', 'No, you!')],
  died: [s('tengkar1', 'Rebutan parkir. Tidak ada yang mau mengalah.', 'We fought over a parking spot. Neither of us would back down.'), s('asep', 'Parkirannya sekarang juga kosong lagi.', 'That spot is empty again by now.')],
  more: [l('Nggak mau damai aja?', 'Why not make peace?'), [s('tengkar2', 'Dia dulu yang minta maaf!', 'He has to say sorry first!'), s('tengkar1', 'Enak saja! Kamu!', 'No way! You first!')], 'baik'],
  snark: [l('Jadi parkirannya dapat siapa?', 'So who got the spot?'), [s('tengkar1', '...Mobil derek.', '...The tow truck.'), s('asep', 'Jadi yang menang truknya.', 'So the truck won.')]],
  bye: [s('tengkar2', 'Tanya dia, siapa yang salah!', 'Ask him whose fault it was!'), s('tengkar1', 'Kamu membela dia, ya?!', 'So you’re on his side?!')],
};
/** Semua sebab meninggal dan ucapannya karangan. Yang berdasar hadis hanya orang berihram. */
export const SOULS: Record<Soul, Tale> = {
  ihram: {
    open: [s('ihram', 'Labbaik Allahumma labbaik...', 'Labbayk Allahumma labbayk...')],
    died: [s('ihram', 'Aku wafat di Arafah, Nak. Masih berihram.', 'I died at Arafah, son. Still in ihram.'), s('asep', 'Di tengah haji, ya, Pak...', 'In the middle of hajj, sir...')],
    more: [l('Kok masih talbiyah, Pak?', 'Why are you still saying it?'), [s('ihram', 'Talbiyahku belum selesai. Aku bangkit melanjutkannya.', 'My talbiyah wasn’t finished. I rose still saying it.'), s('asep', 'Berarti yang terakhir itu yang kebawa.', 'So whatever came last is what comes along.')], 'netral'],
    snark: [l('Gue dulu hafalnya lirik lagu klub.', 'All I ever memorised was club songs.'), [s('ihram', 'Sekarang masih hafal, Nak?', 'Do you still know them now, son?'), s('asep', 'Nggak satu pun, Pak.', 'Not a single one, sir.')]],
    bye: [s('ihram', 'Jalan terus, Nak. Semua menuju ke sana.', 'Keep walking, son. We are all headed there.'), s('ihram', 'Semoga ada satu doa yang masih kamu ingat, Nak.', 'I hope there is one prayer you still remember, son.')],
    end: [n('Ia terus bertalbiyah, menuju cahaya.', 'He goes on toward the light, still saying the talbiyah.')],
  },
  sujud: {
    open: [s('asep', 'Pak? Bapak nggak apa-apa?', 'Sir? Are you all right?'), s('sujud', 'Tadi aku sedang sujud. Rasanya baru sebentar.', 'I was in sujud just now. It felt like only a moment.')],
    died: [s('sujud', 'Jantungku berhenti di rakaat terakhir.', 'My heart stopped in the last rak’ah.'), s('asep', 'Berarti sujudnya belum selesai, Pak.', 'So that sujud never ended, sir.')],
    more: [l('Bapak nggak takut?', 'Aren’t you afraid?'), [s('sujud', 'Takut, Nak. Hari ini semua orang takut.', 'I am, son. Everyone is afraid today.'), s('asep', 'Kirain cuma gue.', 'I thought it was just me.')], 'netral'],
    snark: [l('Sujud gue paling lama lima detik.', 'My longest sujud was five seconds.'), [s('sujud', 'Setidaknya kamu ingat pernah sujud.', 'At least you remember doing it.'), s('asep', 'Ingat. Jarang, tapi ingat.', 'I do. It was rare, but I do.')]],
    bye: [s('sujud', 'Hati-hati jalannya, Nak.', 'Mind your step, son.'), s('sujud', 'Lima detik pun jangan diremehkan, Nak.', 'Don’t belittle even five seconds, son.')],
    end: [n('Ia berjalan dengan tenang.', 'He walks on, at peace.')],
  },
  mushaf: {
    open: [s('mushaf', 'Tinggal setengah halaman lagi waktu itu.', 'I only had half a page left back then.')],
    died: [s('mushaf', 'Aku lama sakit. Malam itu aku membaca, lalu tertidur.', 'I had been ill for long. That night I was reading, then fell asleep.'), s('asep', 'Kayak ketiduran biasa, ya, Bu.', 'Like dozing off on any other night.')],
    more: [l('Ibu kelihatan tenang.', 'You look calm.'), [s('mushaf', 'Tiap malam ini yang menemaniku.', 'This kept me company every night.'), s('asep', 'Yang nemenin gue tiap malam cuma musik klub.', 'All I had every night was club music.')], 'baik'],
    snark: [l('Gue khatamnya cuma daftar menu bar.', 'The only thing I ever finished reading was a bar menu.'), [s('mushaf', 'Pantas kamu kelihatan haus.', 'No wonder you look thirsty.'), s('asep', 'Haus banget, Bu.', 'So thirsty, ma’am.')]],
    bye: [s('mushaf', 'Iya, Nak. Ibu lanjut baca, ya.', 'Of course, dear. I’ll go on reading.'), s('mushaf', 'Kamu lucu, Nak. Jalannya yang lurus, ya.', 'You’re funny, dear. Walk straight, now.')],
  },
  doa: {
    open: [s('doa', 'Aku sedang berdoa waktu itu.', 'I was praying back then.')],
    died: [s('doa', 'Sudah tua, Nak. Aku pergi sehabis Subuh.', 'Old age, son. I went just after Fajr.'), s('asep', 'Perginya tenang, Kek.', 'A quiet way to go, grandpa.')],
    more: [l('Doain siapa, Kek?', 'Who were you praying for?'), [s('doa', 'Anak-anakku. Semoga mereka juga mendoakanku.', 'My children. I hope they pray for me too.'), s('asep', 'Gue kapan terakhir doain Ibu, ya...', 'When did I last pray for Mum...')], 'baik'],
    snark: [l('Gue doanya cuma pas tanggal tua.', 'I only prayed when I was broke.'), [s('doa', 'Kakek waktu muda juga begitu.', 'So did I, when I was young.'), s('asep', 'Terus berubahnya kapan, Kek?', 'So when did that change?')]],
    bye: [s('doa', 'Kakek doakan jalanmu ringan, Nak.', 'I’ll pray your way is light, son.'), s('doa', 'Berubahnya? Waktu anak Kakek sakit.', 'When did it change? When my child fell ill.')],
  },
  makanan: {
    open: [s('makanan', 'Ini buat tetangga. Belum sempat sampai.', 'This is for my neighbour. I never got there.')],
    died: [s('makanan', 'Terpeleset di tangga, waktu mau mengantar ini.', 'I slipped on the stairs, on my way to bring her this.'), s('asep', 'Cuma mau nganter makanan...', 'Just to bring some food...')],
    more: [l('Tetangganya tahu?', 'Did she know?'), [s('makanan', 'Tidak. Tapi Allah tahu.', 'No. But Allah knows.'), s('asep', 'Berarti nggak ada yang sia-sia, Bu.', 'Then none of it was wasted.')], 'netral'],
    snark: [l('Gue malah nggak kenal tetangga gue.', 'I didn’t even know my neighbours.'), [s('makanan', 'Mungkin mereka kenal kamu, Nak.', 'Maybe they knew you, dear.'), s('asep', 'Kenal. Yang pulangnya selalu subuh.', 'They did. The one who came home at dawn.')]],
    bye: [s('makanan', 'Iya. Ibu jaga dulu makanannya, ya.', 'Go on. I’ll look after this food.'), s('makanan', 'Kalau ketemu mereka, sapa duluan, ya.', 'If you meet them, greet them first.')],
  },
  uang: {
    open: [s('uang', 'Punyaku! Jangan diambil!', 'Mine! Don’t take it!')],
    died: [s('uang', 'Jantungku berhenti waktu menghitungnya. Ini... uang orang banyak.', 'My heart stopped while I was counting it. This... was the people’s money.'), s('asep', 'Uang orang banyak, masih dipegang juga...', 'The people’s money, and still holding on...')],
    more: [l('Di sini mau dipakai buat apa?', 'What would you use it for here?'), [s('uang', 'Aku... tidak bisa melepasnya. Dulu juga begitu.', 'I... can’t let go of it. I never could.'), s('asep', 'Berat, ya, Pak. Padahal cuma kertas.', 'Heavy, isn’t it. And it’s only paper.')], 'netral'],
    snark: [l('Bisa transfer aja nggak, Pak?', 'Can’t you just wire it to me, sir?'), [s('uang', 'Di sini tidak ada yang mau menerimanya!', 'No one here will take it!'), s('asep', 'Baru kali ini duit nggak laku.', 'First time I’ve seen money no one wants.')]],
    bye: [s('uang', 'Pergi sana! Jangan lihat-lihat!', 'Go away! Stop looking!'), s('uang', 'Eh, tunggu! Tolong ambil selembar saja!', 'Wait! Please, take just one!')],
  },
  peminum: {
    open: [s('peminum', 'Satu gelas lagi... habis ini pulang.', 'One more glass... then I’ll go home.')],
    died: [s('peminum', 'Nyetir sambil mabuk. Aku tidak pernah sampai rumah.', 'I drove drunk. I never made it home.'), s('asep', 'Berarti ada yang nungguin di rumah...', 'Someone was waiting at home, then...')],
    more: [l('Masih mau minum?', 'You still want to drink?'), [s('peminum', 'Tidak. Gelasnya yang tidak mau lepas.', 'No. It’s the glass that won’t let go.'), s('asep', 'Tangan gue juga rasanya masih megang gelas.', 'My hand feels like it’s still holding one too.')], 'netral'],
    snark: [l('Cheers dulu, Pak?', 'Cheers, sir?'), [s('peminum', 'Lucu. Napasmu juga bau minuman, Nak.', 'Funny. Your breath smells of it too, son.'), s('asep', '...Kecium, ya?', '...You can tell?')]],
    bye: [s('peminum', 'Pulang, Nak. Langsung pulang.', 'Go home, son. Straight home.'), s('peminum', 'Yang terakhir cheers sama aku juga tidak sampai rumah.', 'The last man I said cheers with never got home either.')],
    end: [s('asep', 'Satu gelas lagi... itu kalimat gue.', 'One more glass... that was my line.')],
  },
  hp: {
    open: [s('hp', 'Bentar, gue lagi balas komentar.', 'Hang on, I’m replying to a comment.')],
    died: [s('hp', 'Nyeberang sambil ngetik hinaan, buat orang yang nggak gue kenal.', 'Crossing the road while typing insults at someone I never even met.'), s('asep', 'Buat orang yang nggak dikenal...', 'For a total stranger...')],
    more: [l('Layarnya mati, Mbak.', 'The screen’s dead, miss.'), [s('hp', 'Tapi jempol gue masih ngetik sendiri.', 'But my thumbs keep typing on their own.'), s('asep', 'Serem juga kalau nggak bisa dihapus.', 'Scary, when nothing can be deleted.')], 'netral'],
    snark: [l('Mau gue bantu like?', 'Want me to like it for you?'), [s('hp', 'Nggak ada sinyal. Isinya cuma komentar gue sendiri.', 'No signal. It’s only my own comments in here.'), s('asep', 'Dibaca ulang semua, dong.', 'So you have to read them all again.')]],
    bye: [s('hp', 'Ya. Ini masih ada yang harus gue balas.', 'Yeah. I still have replies to write.'), s('hp', 'Jangan di-screenshot, ya.', 'Don’t screenshot this.')],
  },
  joget: {
    open: [s('joget', 'Bentar, belum kelar! Satu take lagi!', 'Wait, not done yet! One more take!')],
    died: [s('joget', 'Bikin konten joget di pinggir rel. Keretanya datang duluan.', 'I was filming a dance by the railway. The train came first.'), s('asep', 'Demi satu video...', 'All for one video...')],
    more: [l('Nggak capek?', 'Aren’t you tired?'), [s('joget', 'Capek. Tapi badan gue nggak mau berhenti.', 'I am. But my body won’t stop.'), s('asep', 'Gue juga dulu nggak tahu kapan berhenti.', 'I never knew when to stop either.')], 'netral'],
    snark: [l('Kontennya FYP nggak?', 'Did it go viral?'), [s('joget', 'FYP. Judulnya "Detik-detik".', 'It did. The title was “Her last moments”.'), s('asep', 'Yang nonton banyak, yang nolong nggak ada.', 'Plenty watched. Nobody helped.')]],
    bye: [s('joget', 'Dah! Eh, pegangin HP-nya bentar, dong!', 'Bye! Oh, hold my phone a second!'), s('joget', 'Like sama share, ya... eh, udah nggak bisa.', 'Like and share... oh. Right. You can’t.')],
  },
  judi: {
    open: [s('judi', 'Sekali putar lagi. Pasti balik modal.', 'One more spin. I’ll win it all back.')],
    died: [s('judi', 'Tiga malam nggak tidur, muter terus. Badanku nggak kuat.', 'Three nights without sleep, just spinning. My body gave out.'), s('asep', 'Badan lo juga ikut dipertaruhkan, Bang.', 'You bet your body too, man.')],
    more: [l('Pernah menang?', 'Did you ever win?'), [s('judi', 'Sekali. Habis itu motor, rumah, semuanya hilang.', 'Once. After that the bike, the house, everything was gone.'), s('asep', 'Menangnya sekali, kalahnya seumur hidup.', 'Win once, lose for a lifetime.')], 'netral'],
    snark: [l('Depo berapa, Bang?', 'How much did you put in?'), [s('judi', 'Semuanya.', 'Everything.'), s('asep', 'Bandarnya juga bakal ke sini, kok.', 'The house will end up here too.')]],
    bye: [s('judi', 'Bentar lagi jackpot. Pasti.', 'The jackpot’s close. It has to be.'), s('judi', 'Eh, pinjam dulu seratus?', 'Hey, lend me a hundred?')],
  },
  setang: {
    open: [s('setang', 'Minggir! Gue lagi buru-buru!', 'Move! I’m in a hurry!')],
    died: [s('setang', 'Balapan liar. Taruhannya cuma lima puluh ribu.', 'Street racing. The bet was only fifty thousand.'), s('asep', 'Lima puluh ribu, buat satu nyawa.', 'Fifty thousand, for a life.')],
    more: [l('Buru-buru ke mana?', 'In a hurry to where?'), [s('setang', 'Dulu ke garis finis. Sekarang... nggak tahu.', 'It used to be the finish line. Now... I don’t know.'), s('asep', 'Sama. Gue juga nggak tahu.', 'Same. I don’t know either.')], 'netral'],
    snark: [l('Motornya mana, Bang?', 'So where’s the bike?'), [s('setang', 'Tinggal setangnya. Sama kayak malam itu.', 'Only the handlebars are left. Same as that night.'), s('asep', 'Setidaknya nggak ada yang bisa nilang.', 'At least nobody can fine you now.')]],
    bye: [s('setang', 'Ya udah, minggir!', 'Then move!'), s('setang', 'Mau bonceng? ...Eh, nggak ada joknya.', 'Want a lift? ...Oh. There’s no seat.')],
  },
  selfie: {
    open: [s('selfie', 'Geser dikit, lo masuk frame.', 'Move over, you’re in my frame.')],
    died: [s('selfie', 'Selfie di tepi tebing. Mundur satu langkah lagi, biar bagus.', 'A selfie at a cliff’s edge. One more step back, for a better shot.'), s('asep', 'Selangkah doang...', 'Just one step...')],
    more: [l('Fotonya jadi?', 'Did you get the photo?'), [s('selfie', 'Jadi. Katanya viral. Gue nggak sempat lihat.', 'Yes. They say it went viral. I never got to see it.'), s('asep', 'Semua orang lihat, kecuali lo.', 'Everyone saw it but you.')], 'netral'],
    snark: [l('Lo pakai filter apa?', 'Which filter is that?'), [s('selfie', 'Di sini nggak ada filter. Kelihatan semua.', 'There are no filters here. Everything shows.'), s('asep', 'Berarti gue juga kelihatan, ya.', 'Then I show too.')]],
    bye: [s('selfie', 'Eh, foto bareng dulu!', 'Hey, one photo together first!'), s('selfie', 'Muka lo juga nggak pakai filter, tuh.', 'Your face has no filter either, you know.')],
  },
  tengkar1: quarrel, tengkar2: quarrel,
};

/** Cara Asep menanyakan sebab meninggalnya, dan cara pamitnya, sesuai orangnya. */
export const WORDS: Record<Exclude<Soul, 'tengkar2'>, { how: L; leave: L }> = {
  ihram: { how: l('Bapak wafatnya di mana?', 'Where did you pass away, sir?'), leave: l('Duluan ya, Pak.', 'I’ll go on ahead, sir.') },
  sujud: { how: l('Meninggalnya waktu salat, Pak?', 'Did you die while praying, sir?'), leave: l('Mari, Pak.', 'Excuse me, sir.') },
  mushaf: { how: l('Meninggalnya waktu ngaji, Bu?', 'Did you die while reading it?'), leave: l('Silakan dilanjut bacanya, Bu.', 'Please, go on with your reading.') },
  doa: { how: l('Kakek meninggalnya kenapa?', 'How did you die, grandpa?'), leave: l('Permisi dulu, Kek.', 'I’ll be on my way, grandpa.') },
  makanan: { how: l('Ibu meninggalnya kenapa?', 'How did you die, ma’am?'), leave: l('Duluan ya, Bu.', 'I’ll go on ahead, ma’am.') },
  uang: { how: l('Meninggalnya lagi ngapain, Pak?', 'What were you doing when you died?'), leave: l('Iya, ini mau pergi.', 'All right, I’m leaving.') },
  peminum: { how: l('Habis minum, terus kenapa, Pak?', 'What happened after you drank, sir?'), leave: l('Saya jalan dulu, Pak.', 'I’d better go, sir.') },
  hp: { how: l('Meninggalnya gara-gara HP?', 'Did the phone get you killed?'), leave: l('Ya udah, lanjutin aja.', 'Fine, carry on.') },
  joget: { how: l('Meninggalnya pas lagi joget?', 'Did you die dancing?'), leave: l('Gue tinggal, ya.', 'I’ll leave you to it.') },
  judi: { how: l('Meninggalnya gara-gara judi, Bang?', 'Did gambling kill you, man?'), leave: l('Udah, Bang. Gue jalan dulu.', 'Enough, man. I’m off.') },
  setang: { how: l('Meninggalnya kecelakaan, Bang?', 'Was it a crash, man?'), leave: l('Silakan, duluan aja.', 'Go ahead, after you.') },
  selfie: { how: l('Meninggalnya lagi foto?', 'Did you die taking a photo?'), leave: l('Iya, ini gue geser.', 'Okay, I’m moving.') },
  tengkar1: { how: l('Kalian meninggalnya kenapa?', 'How did you two die?'), leave: l('Terusin aja. Gue nggak ikutan.', 'Carry on. Leave me out of it.') },
};

export const REALISE: Say[] = [
  s('asep', 'Kalau gue... terakhir di lantai klub. Habis tiga gelas.', 'And me... I was last on the floor of a club. After three glasses.'),
  s('asep', 'Jadi ini keadaan terakhir gue.', 'So this is how I ended.'),
];
export const FRIEND: Say[] = [s('asep', 'Eh, itu... Bro! Ini gue, Asep!', 'Hey, that’s... Bro! It’s me, Asep!')];
export const PASSED: Say[] = [
  n('Ia lewat tanpa menoleh.', 'He passes without turning his head.'),
  s('asep', 'Padahal dulu tiap malam dia yang manggil gue.', 'He used to call me out every single night.'),
];

export const MUM: Say[] = [
  s('asep', 'Ibu...?', 'Mum...?'),
  s('asep', 'Bu! Ini Asep, Bu!', 'Mum! It’s Asep!'),
];
export const MUM_TURNS: Say = s('ibu', 'Asep... anakku.', 'Asep... my child.');
/** Satu kalimat yang berbeda, menurut kenangan malam Ibu sakit. */
export const MUM_KNOWS: Record<Deed, Say> = {
  good: s('ibu', 'Ibu ingat obat yang kamu antar malam itu.', 'I remember the medicine you brought me that night.'),
  tried: s('ibu', 'Ibu ingat kamu menemani sampai pagi.', 'I remember you staying with me until morning.'),
  bad: s('ibu', 'Malam itu Ibu menunggu kamu mengangkat telepon.', 'That night I waited for you to pick up the phone.'),
};
export const MUM_GOES: Say[] = [
  s('ibu', 'Tapi hari ini Ibu pun takut, Nak. Ibu harus terus jalan.', 'But today I am afraid too, dear. I have to keep walking.'),
  s('asep', 'Bentar, Bu... jangan buru-buru.', 'Wait, Mum... don’t rush off.'),
];
export const ALONE: Say[] = [
  n('Dulu, selalu Asep yang buru-buru pergi.', 'It used to be Asep who was always rushing off.'),
];
export const ONWARD: Say[] = [n('Semua berjalan ke arah yang sama. Masing-masing sendirian.', 'They all walk the same way. Each of them alone.')];
