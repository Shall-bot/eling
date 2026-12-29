import type { L } from '../core/i18n';
import { MANNERS, type Say, type Who } from './club';
import { BOSS, CHILD, MOTHER, NEIGHBOUR, type Tale } from './kenangan';

// BELUM DITINJAU. Dasarnya: kitab dibaca sendiri (Al-Isra 13-14), anggota tubuh bersaksi (Yasin 65, Fussilat 20-21),
// yang dizalimi mengambil haknya (Muslim 2581), kitab di tangan kanan (Al-Insyiqaq 7). Semua ucapannya karangan sendiri.
const l = (id: string, en: string): L => ({ id, en });
const s = (who: Who, id: string, en: string): Say => ({ who, text: l(id, en) });
const n = (id: string, en: string): Say => ({ text: l(id, en) });

/** Anggota tubuh yang bersaksi; urutannya sama dengan gambar saksi.png. */
export const LIGHTS = ['tangan', 'kaki', 'lisan', 'telinga', 'mata'] as const;
export type Light = (typeof LIGHTS)[number];
export const OPEN = l('Buka kitab', 'Open the book');

/** Satu halaman kitab: tempat kejadiannya, siapa yang ada di sana, saksinya, dan tanggapan Asep. */
export interface Page {
  deed: string; title: L; host: Who; art: string; /** Kaki tokohnya dan kaki Asep di gambar tempat itu. */ hostAt: [number, number, number]; asepAt: [number, number];
  need: Light; lines(deed: 'good' | 'tried' | 'bad', manner: 'good' | 'bad'): Say[];
  witness: Say; /** Mengaku dan mengelak: kalau perbuatannya buruk, lalu kalau baik. */ own: [L, L]; deny: [L, L]; /** Sindiran Asep kalau perbuatannya buruk, lalu kalau baik. */ jab: [L, L];
}
const talk = (who: Who): Page['lines'] => (deed) => {
  const m = MANNERS[who]!, ok = deed !== 'bad';
  return [m.ask, { who: 'asep', text: ok ? m.good : m.bad }, ok ? m.afterGood : m.afterBad];
};
const tale = (t: Tale): Page['lines'] => (deed, manner) => [t.ask, { who: 'asep', text: manner === 'bad' ? t.rude : t.kind }, ...t[deed]];

export const PAGES: Record<string, Page> = {
  teman: { deed: 'klub-utang', title: l('Utang seorang teman', 'A friend’s debt'), host: 'teman', art: 'klub', hostAt: [402, 148, 0], asepAt: [368, 154], need: 'lisan',
    lines: talk('teman'),
    witness: s('saksi', 'Aku lisanmu. Lewat aku kau mempermalukannya di depan orang.', 'I am your tongue. Through me you shamed him in front of everyone.'),
    own: [l('Iya. Gue bikin dia malu.', 'Yes. I shamed him.'), l('Iya. Gue tahu rasanya nggak punya duit.', 'Yes. I know what it’s like to be broke.')], deny: [l('Dia ketawa, kok. Nggak marah.', 'He was laughing. He wasn’t upset.'), l('Masa gitu doang dicatat?', 'You wrote down something that small?')],
    jab: [l('Yang ngutang dia, yang dicatat gue.', 'He owed the money, and I’m the one on record.'), l('Sampai sekarang belum dibayar, lho.', 'He still hasn’t paid me back, you know.')] },
  bartender: { deed: 'klub-bartender', title: l('Kepada bartender', 'To the bartender'), host: 'bartender', art: 'klub', hostAt: [222, 101, 14], asepAt: [222, 152], need: 'lisan',
    lines: talk('bartender'),
    witness: s('saksi', 'Aku lisanmu. Bentakan itu keluar dariku.', 'I am your tongue. Those harsh words came out of me.'),
    own: [l('Iya. Gue bentak dia.', 'Yes. I snapped at him.'), l('Iya. Malam itu gue emang capek.', 'Yes. I really was tired that night.')], deny: [l('Nggak bentak, kok. Cuma keras.', 'I didn’t shout. I was just loud.'), l('Cuma jawab doang, kan?', 'All I did was answer him.')],
    jab: [l('Bintang satu buat kitabnya. Terlalu detail.', 'One star for this book. Too detailed.'), l('Tuh, gue sopan. Bingkai dong.', 'See, I was polite. Frame that one.')],
    },
  sunyi: { deed: 'klub-sunyi', title: l('Kepala yang berisik', 'A noisy head'), host: 'tamu1', art: 'klub', hostAt: [300, 132, 0], asepAt: [266, 138], need: 'telinga',
    lines: talk('tamu1'),
    witness: s('saksi', 'Aku telingamu. Aku mendengar ia butuh teman, dan kau menyuruhnya minggir.', 'I am your ears. I heard that she needed someone, and you told her to move.'),
    own: [l('Iya. Gue suruh dia minggir.', 'Yes. I told her to move.'), l('Iya. Gue dengerin dia.', 'Yes. I listened to her.')], deny: [l('Dia nggak bilang mau cerita, kok.', 'She never said she wanted to talk.'), l('Gue cuma nawarin, kok.', 'I only offered.')],
    jab: [l('Musiknya kencang banget. Mana kedengaran.', 'The music was so loud. How could I hear?'), l('Psikolog aja bayar. Gue gratis.', 'Therapists charge for that. I was free.')] },
  pulang: { deed: 'klub-pulang', title: l('Orang yang mau pulang', 'The one heading home'), host: 'tamu3', art: 'klub', hostAt: [143, 262, 0], asepAt: [177, 268], need: 'tangan',
    lines: talk('tamu3'),
    witness: s('saksi', 'Aku tanganmu. Aku yang menyodorkan gelas itu kepadanya.', 'I am your hands. I am the one who passed him that glass.'),
    own: [l('Iya. Gue yang nyodorin gelasnya.', 'Yes. I handed him the glass.'), l('Iya. Biar dia cepat sampai rumah.', 'Yes. So he’d get home soon.')], deny: [l('Dia sendiri yang mau nambah.', 'He wanted another one himself.'), l('Cuma pesenin ojek, kan?', 'I only got him a ride.')],
    jab: [l('Dia yang minum, kok gue yang ditanya?', 'He drank it, so why ask me?'), l('Ojeknya gue kasih bintang lima juga.', 'I even gave the driver five stars.')] },
  telepon: { deed: 'klub-telepon', title: l('Telepon yang berdering', 'The ringing phone'), host: 'tamu5', art: 'klub', hostAt: [548, 122, 0], asepAt: [514, 128], need: 'telinga',
    lines: talk('tamu5'),
    witness: s('saksi', 'Aku telingamu. Aku mendengar dering itu, lalu tawamu.', 'I am your ears. I heard the phone ring, and then your laughter.'),
    own: [l('Iya. Gue ngetawain dia.', 'Yes. I laughed at him.'), l('Iya. Gue suruh dia angkat.', 'Yes. I told him to pick up.')], deny: [l('Cuma bercanda, kok.', 'It was only a joke.'), l('Yang ngangkat kan dia, bukan gue.', 'He’s the one who picked up, not me.')],
    jab: [l('Yang nelepon ibunya, yang disidang gue.', 'His mum called, and I’m the one on trial.'), l('Layanan pelanggan ibu-ibu, dua puluh empat jam.', 'Mums’ customer service, open all night.')] },
  pucat: { deed: 'klub-pucat', title: l('Orang yang cemas', 'The one who worried'), host: 'tamu6', art: 'klub', hostAt: [590, 262, 0], asepAt: [554, 268], need: 'mata',
    lines: talk('tamu6'),
    witness: s('saksi', 'Aku matamu. Aku melihatnya cemas, dan kau tetap berpaling.', 'I am your eyes. I saw that he was worried, and still you turned away.'),
    own: [l('Iya. Gue nyolot sama dia.', 'Yes. I snapped at him.'), l('Iya. Gue bilang makasih.', 'Yes. I said thanks.')], deny: [l('Dia duluan yang ngatain muka gue.', 'He started it, talking about my face.'), l('Bilang makasih doang, kok.', 'I only said thanks.')],
    jab: [l('Dia bilang muka gue pucat. Ya emang bener, sih.', 'He said I looked pale. Well, he had a point.'), l('Gue emang baik dari sananya.', 'What can I say, I was born nice.')] },
  tetangga: { deed: 'kenangan-tetangga', title: l('Kakek di ujung gang', 'The old neighbour'), host: 'kakek', art: 'k-kampung', hostAt: [135, 236, 0], asepAt: [170, 242], need: 'tangan',
    lines: tale(NEIGHBOUR),
    witness: s('saksi', 'Aku tanganmu. Aku diam saja di dalam sakumu.', 'I am your hands. I stayed in your pockets.'),
    own: [l('Iya. Gue tinggalin Kakek.', 'Yes. I left him there.'), l('Iya. Gue bantu Kakek.', 'Yes. I helped him.')], deny: [l('Gue kira ada orang lain yang bantu.', 'I thought someone else would help.'), l('Cuma geser barang, kok.', 'I only moved some boxes.')],
    jab: [l('Kan gue bukan tukang angkut.', 'I wasn’t a mover, you know.'), l('Encok gue belum sembuh sampai mati.', 'My back never recovered from that.')] },
  anak: { deed: 'kenangan-anak', title: l('Anak di tengah hujan', 'The boy in the rain'), host: 'anak', art: 'k-hujan', hostAt: [135, 236, 0], asepAt: [170, 242], need: 'kaki',
    lines: tale(CHILD),
    witness: s('saksi', 'Aku kakimu. Akulah yang melangkah pergi.', 'I am your feet. I am the one who walked away.'),
    own: [l('Iya. Gue tinggal naik mobil.', 'Yes. I got in the car and left him.'), l('Iya. Gue nggak tega lihat dia.', 'Yes. I couldn’t just leave him.')], deny: [l('Gue nggak lihat dia masih di situ.', 'I didn’t see he was still there.'), l('Orang lain juga pasti berhenti.', 'Anyone would have stopped.')],
    jab: [l('Jok mobilnya kulit. Sayang kalau basah.', 'The car had leather seats. They’d get wet.'), l('Korannya nggak gue beli, sih. Catat juga?', 'I didn’t buy the paper, though. Is that in here too?')] },
  bos: { deed: 'kenangan-bos', title: l('Uang yang hilang', 'The missing money'), host: 'bos', art: 'k-kantor', hostAt: [513, 180, 12], asepAt: [500, 236], need: 'lisan',
    lines: tale(BOSS),
    witness: s('saksi', 'Aku lisanmu. Yang benar tidak pernah kauucapkan lewat aku.', 'I am your tongue. You never let me speak the truth.'),
    own: [l('Iya. Uangnya gue yang pakai.', 'Yes. I took the money.'), l('Iya. Gue ngaku ke Bos.', 'Yes. I owned up to my boss.')], deny: [l('Bukan gue. Notanya yang hilang.', 'Not me. The receipts went missing.'), l('Kan emang gue yang salah.', 'Well, it was my fault.')],
    jab: [l('Lima ratus ribu doang. Bos gue korupsinya lebih gede.', 'It was only five hundred thousand. My boss stole more.'), l('Jujur, terus dipotong gaji. Untung akhirat nyatet.', 'I was honest and lost my pay. Good thing someone kept a record.')] },
  ibu: { deed: 'kenangan-ibu', title: l('Ibu', 'Mum'), host: 'ibu', art: 'k-rumah', hostAt: [187, 257, 13], asepAt: [226, 268], need: 'telinga',
    lines: tale(MOTHER),
    witness: s('saksi', 'Aku telingamu. Aku mendengar batuknya. Juga dering yang ketiga.', 'I am your ears. I heard her cough. And the third call.'),
    own: [l('Iya. Gue tinggalin Ibu.', 'Yes. I left her.'), l('Iya. Malam itu gue di rumah.', 'Yes. I was home that night.')], deny: [l('HP gue silent, Bu. Sumpah.', 'My phone was on silent, Mum. I swear.'), l('Harusnya dari dulu gue di rumah.', 'I should have been home long before that.')],
    jab: [l('...Yang ini gue nggak bisa bercanda.', '...I can’t joke about this one.'), l('Jagain Ibu semalam doang, dibikin satu halaman.', 'One night with Mum, and it gets a whole page.')] },
};

/** Lembar percakapan wajib selalu ada; yang opsional baru ada kalau orangnya dulu diajak bicara. Lembar Ibu selalu terakhir. */
const ORDER = ['teman', 'bartender', 'sunyi', 'pulang', 'telepon', 'pucat', 'tetangga', 'anak', 'bos', 'ibu'] as const;
export const leaves = (deeds: Record<string, unknown>): string[] => ORDER.filter((k) => PAGES[k]!.deed in deeds);
/** Obrolan opsional: tetap dihitung di bulatan, penagih, dan Mizan, tapi lembarnya cuma terbalik cepat supaya Hisab tidak kepanjangan. */
const BRIEF: readonly string[] = ['sunyi', 'pulang', 'telepon', 'pucat'];
export const opened = (deeds: Record<string, unknown>): string[] => leaves(deeds).filter((k) => !BRIEF.includes(k));
export const SKIM = n('Lembar lain terbalik cepat. Obrolan sekilas di klub pun tercatat.', 'More pages flick past. Even the brief talks at the club are written down.');
export const BEFORE: Say[] = [n('Kitab ini memuat semua yang pernah Asep perbuat. Ia harus membacanya sendiri.', 'This book holds everything Asep ever did. He must read it himself.')];
export const MISSION = l('Buka kitabnya', 'Open the book');
/** Jalan ke kitab: membawa api dari obor ke obor. Teka-tekinya karangan sendiri, tanpa makna agama. */
export const FIRE = {
  open: [
    n('Gelap sekali. Pintu ke kitab baru terbuka kalau semua obor di sini menyala.', 'It is so dark. The way to the book opens only when every torch in here is lit.'),
  ],
  wind: [
    n('Di sini ada angin. Dan mangkuk yang retak tidak menyala lama.', 'There is wind in here. And the cracked bowls do not burn for long.'),
  ],
  /** Obor tangan: diangkat, lalu ditaruh lagi. Apinya hanya berkurang selama dibawa. */
  take: l('Angkat', 'Pick up'), drop: l('Taruh', 'Put down'),
  bare: l('Butuh sesuatu buat bawa apinya.', 'I need something to carry the fire with.'),
  mission: l('Nyalakan semua obor', 'Light every torch'),
  out: l('Yah, mati. Ambil lagi, deh.', 'It went out. Let’s get some more.'),
  fade: l('Keburu padam! Harus lari, satu sisi dulu baru pindah.', 'Too slow! I have to run, and finish one side before the other.'),
  blown: l('Ketiup angin! Harus nunggu reda.', 'The wind blew it out! I have to wait for it to stop.'),
};
/** Perasaan tidak enak selagi menjelajah. */
export const UNEASY = [l('Kok... perasaan gue nggak enak, ya.', 'I... have a bad feeling about this.'), l('Jangan nengok ke belakang, Sep.', 'Don’t look back, Sep.'), l('Lampunya kenapa kedip-kedip, sih?', 'Why does the light keep flickering?')];

export const REACT = {
  bad: n('Tintanya hitam. Kitab itu menunggu jawaban Asep.', 'The ink is black. The book waits for Asep’s answer.'),
  good: n('Hurufnya bercahaya. Kitab itu menunggu jawaban Asep.', 'The letters glow. The book waits for Asep’s answer.'),
  owned: s('asep', '...Gue nggak punya alasan.', '...I have no excuse.'),
  glad: s('asep', 'Kirain nggak ada yang lihat.', 'I thought nobody saw.'),
  modest: n('Semuanya tercatat. Tidak ada yang tertukar.', 'Everything is written. Nothing gets mixed up.'),
  gag: s('asep', 'Dengerin dulu, gue tuh cuma— mmph!', 'Just listen, I was only— mmph!'),
  sealed: n('Mulut Asep terkunci.', 'Asep’s mouth is sealed.'),
  released: s('asep', '...Hah. Hah... Iya. Itu gue.', '...Hah. Hah... Yes. That was me.'),
};

/** `reply` = tanggapan untuk minta maaf, diam, dan celetukan. */
export interface Answer { say: Say; sorry: L; jab: L; gag: L; reply: [L, L, L] }
/** Yang dulu dizalimi. `forgive` = merelakan; yang tidak rela mengambil sebagian kebaikan Asep. `rude` = kalau orangnya akhirnya ditolong, dan yang salah cuma ucapannya. */
export interface Claim extends Answer { who: Who; art: string; when: string[]; forgive: boolean; rude?: Answer }
export const CLAIMS: Claim[] = [
  { who: 'teman', art: 'teman-putih', when: ['klub-utang'], forgive: true,
    say: s('teman', 'Lo permaluin gue di depan orang-orang, Sep. Gue ketawa, padahal malu.', 'You shamed me in front of everyone, Sep. I laughed, but it hurt.'), sorry: l('Maaf, Bro. Harusnya gue ngomong berdua aja.', 'Sorry, bro. I should have told you in private.'), jab: l('Kalau gitu utang lo lunas, deh.', 'Then let’s call your debt settled.'), gag: l('Anggap aja kita imp— mmph!', 'Let’s just say we’re ev— mmph!'),
    reply: [l('Udahlah. Gue juga banyak salah sama lo.', 'Let it go. I’ve wronged you plenty too.'), l('Diam aja lo? Ya udah. Gue ikhlasin, Sep.', 'Nothing to say? Fine. I forgive you, Sep.'), l('Masih aja bahas utang. Udah, gue maafin.', 'Still on about the debt. Forget it, you’re forgiven.')] },
  { who: 'bartender', art: 'bartender-putih', when: ['klub-bartender'], forgive: true,
    say: s('bartender', 'Malam itu Mas membentak saya. Saya cuma bertanya.', 'You shouted at me that night. I only asked a question.'), sorry: l('Maaf, Mas. Padahal cuma Mas yang nanya kabar gue.', 'I’m sorry. You were the only one who asked how I was.'), jab: l('Tipnya kurang, ya?', 'Was the tip too small?'), gag: l('Bilang aja mau ber— mmph!', 'Just tell me how mu— mmph!'),
    reply: [l('Sudah saya maafkan, Mas. Dari dulu.', 'I forgave you, sir. A long time ago.'), l('Nggak apa-apa, Mas. Saya sudah biasa menunggu jawaban.', 'It’s all right, sir. I’m used to waiting for an answer.'), l('Mas nggak pernah kasih tip. Tapi sudah saya maafkan.', 'You never tipped, sir. But I forgive you.')] },
  { who: 'tamu1', art: 'tamu1-putih', when: ['klub-sunyi'], forgive: true,
    say: s('tamu1', 'Malam itu aku hampir cerita. Kamu suruh aku minggir.', 'I almost opened up that night. You told me to move.'), sorry: l('Maaf. Harusnya gue duduk dan dengerin.', 'I’m sorry. I should have sat down and listened.'), jab: l('Ya udah, cerita sekarang aja.', 'All right, tell me now.'), gag: l('Gue dengerin, nih. Mulai dari ma— mmph!', 'I’m listening. Start from the beg— mmph!'),
    reply: [l('Kamu juga lagi berisik di dalam, kan? Aku maafin.', 'You were noisy inside too, weren’t you? I forgive you.'), l('Sekarang kamu tahu rasanya nggak bisa cerita. Aku maafin.', 'Now you know how it feels to have no words. I forgive you.'), l('Sekarang malah kamu yang nggak bisa ngomong. Udah, aku maafin.', 'And now you’re the one who can’t talk. It’s fine, I forgive you.')] },
  { who: 'tamu3', art: 'tamu3-putih', when: ['klub-pulang'], forgive: false,
    say: s('tamu3', 'Gue udah mau pulang malam itu. Lo yang nahan.', 'I was about to go home that night. You held me back.'), sorry: l('Maaf. Harusnya gue suruh lo pulang.', 'I’m sorry. I should have sent you home.'), jab: l('Kan gelasnya gue yang traktir.', 'Hey, that glass was on me.'), gag: l('Gratis, lho, itu gel— mmph!', 'It was free, you kn— mmph!'),
    reply: [l('Anak gue ketiduran nunggu di depan pintu. Maaf aja nggak cukup.', 'My kid fell asleep waiting at the door. Sorry isn’t enough.'), l('Anak gue nungguin sampai ketiduran di depan pintu. Gue minta hak gue.', 'My kid fell asleep waiting at the door. I want what I’m owed.'), l('Yang bayar bukan lo. Anak gue, yang nunggu di depan pintu.', 'You didn’t pay for it. My kid did, waiting at the door.')] },
  { who: 'tamu5', art: 'tamu5-putih', when: ['klub-telepon'], forgive: false,
    say: s('tamu5', 'Lo ngetawain gue, jadi teleponnya nggak gue angkat. Itu telepon terakhir dari nyokap.', 'You laughed at me, so I didn’t pick up. It was my mum’s last call.'), sorry: l('Maaf... Gue nggak tahu itu yang terakhir.', 'I’m sorry... I didn’t know it was the last one.'), jab: l('Ya mana gue tahu itu yang terakhir.', 'How was I supposed to know it was the last?'), gag: l('Kan lo sendiri yang nggak ang— mmph!', 'You’re the one who didn’t pi— mmph!'),
    reply: [l('Gue juga nggak tahu, Sep. Tapi gue tetap minta hak gue.', 'Neither did I, Sep. But I still want what I’m owed.'), l('Nyokap gue juga cuma dapat diam. Gue minta hak gue.', 'Silence is all my mum got too. I want what I’m owed.'), l('Masih sempat ngeles. Gue minta hak gue.', 'Still making excuses. I want what I’m owed.')] },
  { who: 'tamu6', art: 'tamu6-putih', when: ['klub-pucat'], forgive: true,
    say: s('tamu6', 'Gue cuma khawatir waktu itu. Lo malah nyolot.', 'I was just worried about you. You snapped at me.'), sorry: l('Maaf, Bro. Ternyata lo yang benar.', 'Sorry, bro. Turns out you were right.'), jab: l('Sekarang masih pucat, nggak?', 'Do I still look pale?'), gag: l('Kayaknya udah mending— mmph!', 'I think it’s better n— mmph!'),
    reply: [l('Gue juga berharap gue salah, bro. Gue maafin.', 'I wish I’d been wrong, bro. I forgive you.'), l('Ya udah, bro. Gue ikhlas.', 'It’s all right, bro. I’ve let it go.'), l('Makin pucat, bro. Ya udah, gue ikhlas.', 'Even paler, bro. It’s fine, I’ve let it go.')] },
  { who: 'kakek', art: 'kakek-putih', when: ['kenangan-tetangga', 'kenangan-tetangga-sikap'], forgive: true,
    say: s('kakek', 'Kakek menunggumu sore itu, Nak.', 'I waited for you that afternoon, son.'), sorry: l('Maaf, Kek. Harusnya saya buka jalannya dulu.', 'I’m sorry, sir. I should have cleared the way first.'), jab: l('Kakek nggak lewat jalan lain aja?', 'Couldn’t you have gone another way?'), gag: l('Kan bisa muter lewat— mmph!', 'You could go round by th— mmph!'),
    reply: [l('Kakek ridha, Nak. Semoga jalanmu dimudahkan.', 'I hold nothing against you, son. May your way be made easy.'), l('Tidak apa-apa, Nak. Kakek sudah lama merelakannya.', 'It’s all right, son. I let it go long ago.'), l('Tidak ada jalan lain, Nak. Tapi Kakek ridha.', 'There was no other way, son. But I hold nothing against you.')],
    rude: { say: s('kakek', 'Kamu suruh Kakek lewat jalan lain, Nak. Padahal cuma itu jalannya.', 'You told me to take another way, son. There was only that one.'), sorry: l('Maaf, Kek. Omongan saya waktu itu nggak sopan.', 'I’m sorry, sir. That was rude of me.'), jab: l('Tapi akhirnya saya bantu, kan, Kek?', 'But I did help in the end, didn’t I?'), gag: l('Berarti kan nggak usah dihit— mmph!', 'So it shouldn’t cou— mmph!'),
    reply: [l('Kakek ridha, Nak. Yang Kakek ingat, kamu mau membantu.', 'I hold nothing against you, son. What I remember is that you helped.'), l('Tidak apa-apa, Nak. Kakek sudah lama merelakannya.', 'It’s all right, son. I let it go long ago.'), l('Iya, dan Kakek berterima kasih. Kakek ridha.', 'You did, and I’m grateful. I hold nothing against you.')] } },
  { who: 'anak', art: 'anak-putih', when: ['kenangan-anak', 'kenangan-anak-sikap'], forgive: false,
    say: s('anak', 'Kakak lihat aku kehujanan. Aku tahu Kakak lihat.', 'You saw me in the rain. I know you saw me.'), sorry: l('Maaf, Dek. Gue lihat, tapi gue pergi.', 'I’m sorry, kid. I saw you, and I left.'), jab: l('Korannya gue borong sekarang, deh.', 'I’ll buy all your papers now.'), gag: l('Tiga-tiganya, gue baya— mmph!', 'All three, I’ll pa— mmph!'),
    reply: [l('Aku nunggu Kakak balik. Lama banget. Aku mau hakku.', 'I waited for you to come back. For so long. I want what’s mine.'), l('Waktu itu Kakak juga diam. Aku mau hakku.', 'You said nothing back then too. I want what’s mine.'), l('Korannya udah basah semua, Kak. Aku mau hakku.', 'The papers are all soaked. I want what’s mine.')],
    rude: { say: s('anak', 'Kakak bilang aku basah semua, terus disuruh minggir.', 'You said I was dripping everywhere, and told me to move.'), sorry: l('Maaf, Dek. Lo lagi kedinginan, malah gue usir.', 'I’m sorry, kid. You were freezing, and I shooed you away.'), jab: l('Kan emang basah.', 'Well, you were wet.'), gag: l('Orang lagi hujan, ya pas— mmph!', 'It was raining, of cour— mmph!'),
    reply: [l('Kakak emang nolongin. Tapi yang itu sakit, Kak. Aku mau hakku.', 'You did help me. But that hurt. I want what’s mine.'), l('Aku cuma nawarin koran, Kak. Aku mau hakku.', 'I was only selling papers. I want what’s mine.'), l('Tiap orang juga bilang gitu ke aku. Aku mau hakku.', 'That’s what everyone says to me. I want what’s mine.')] } },
  { who: 'ujang', art: 'bangkit8', when: ['kenangan-bos'], forgive: false,
    say: s('ujang', 'Saya Ujang. Gaji saya dipotong karena uang yang Mas pakai.', 'I’m Ujang. They cut my pay for the money you took.'), sorry: l('Maaf, Pak. Harusnya saya yang bayar.', 'I’m sorry, Pak Ujang. I should have been the one to pay.'), jab: l('Bisa nyicil, nggak, Pak?', 'Can I pay you back in instalments?'), gag: l('Lima kali, tanpa bung— mmph!', 'Five payments, no inter— mmph!'),
    reply: [l('Anak saya nggak jadi sekolah bulan itu. Saya ambil hak saya, Mas.', 'My child missed school that month. I’m taking what is mine, sir.'), l('Waktu gaji saya dipotong, Mas juga diam. Saya ambil hak saya.', 'You kept quiet when they cut my pay too. I’m taking what is mine.'), l('Di sini uang nggak laku, Mas. Saya ambil hak saya.', 'Money is worth nothing here, sir. I’m taking what is mine.')] },
  { who: 'bos', art: 'bos-putih', when: ['kenangan-bos-sikap'], forgive: true,
    say: s('bos', 'Kamu pernah bilang saya bawel.', 'You once told me to quit nagging.'), sorry: l('Maaf, Pak. Saya nggak sopan.', 'I’m sorry, sir. That was rude.'), jab: l('Ini juga lagi bawel, Pak.', 'You’re nagging right now, sir.'), gag: l('Dari tadi kan Bapak yang ngo— mmph!', 'You’re the one who keeps talk— mmph!'),
    reply: [l('...Memang saya bawel. Sudahlah, impas.', '...Well, I was. Forget it, we’re even.'), l('Tumben diam. Sudahlah, impas.', 'Quiet for once. Forget it, we’re even.'), l('...Akhirnya kamu yang diam. Sudahlah, impas.', '...Finally, you’re the quiet one. Forget it, we’re even.')] },
];
export const SETTLE = {
  open: [n('Kitabnya sudah dibaca. Sekarang, siapa pun yang pernah dizalimi boleh meminta haknya.', 'The book has been read. Now, anyone who was wronged may ask for what they are owed.')],
  none: [n('Asep menunggu. Tidak ada seorang pun yang datang menagih.', 'Asep waits. No one comes to claim anything.'), s('asep', '...Alhamdulillah.', '...Praise God.')],
  quiet: l('(diam)', '(say nothing)'),
  /** Kebaikan Asep diambil. */
  take: s('asep', 'Eh... cahaya gue...', 'Wait... my light...'),
  taken: n('Kebaikan itu sekarang milik orang yang dulu dizaliminya.', 'That good deed now belongs to the one he wronged.'),
  /** Kebaikannya habis, jadi dosa orang itu dipindahkan. */
  empty: n('Orang itu menagih, tapi cahaya Asep sudah habis.', 'They ask for their due, but Asep has no light left.'),
  refuse: s('asep', 'Itu... itu bukan dosa gue!', 'That... that’s not my sin!'),
  broke: n('Maka dosa orang itu dipindahkan kepada Asep.', 'So that person’s sin is moved onto Asep.'),
  mum: [n('Yang terakhir datang adalah Ibu.', 'The last to come is Mum.'), s('asep', 'Bu... ambil aja, Bu. Semuanya.', 'Mum... take it. Take all of it.'), n('Ibu menatapnya lama. Ia tidak meminta apa-apa.', 'She looks at him for a long time. She asks for nothing.')],
};
export const RECEIVE = {
  rapi: [n('Kitab itu datang dari depan, dan Asep menerimanya dengan tangan kanan.', 'The book comes from ahead, and Asep receives it in his right hand.'), s('asep', 'Tangan kanan... Ya Allah, tangan kanan!', 'My right hand... O Allah, my right hand!')],
  kumal: [n('Kitab itu tidak datang dari depan.', 'The book does not come from ahead.'), s('asep', 'Kok... dari belakang?', 'Why... from behind?')],
  end: [n('Kitab itu menutup. Yang tersisa tinggal ditimbang.', 'The book closes. All that remains is to be weighed.')],
};
