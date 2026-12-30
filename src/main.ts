import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import './ui/gt.css';
import './ui/ikon.css';
import './entrance/entrance.js';
import { wakeAudio } from './core/audio';
import { landscape } from './core/orient';
import { AREAS, HALLS, newGame, newGrave, persist, save } from './core/store';
import { MANNERS } from './content/club';
import { LESSON } from './content/shirath';
import { disclaimer, ending, failScreen, realmIntro, tone } from './ui/gt';
import { credits, preloadCredits } from './ui/kredit';
import { mainMenu, preloadMenu } from './ui/menu';
import { guardOrientation } from './ui/putar';

declare const putarEntrance: { denganCap(o: { suara: string; saatGelap: () => void | Promise<void> }): Promise<void> };

document.documentElement.lang = save.settings.lang;

/** Alur game: entrance → menu → disclaimer → klub → kubur → empat kenangan → wujud amal di kubur → Ba'ats → enam area Mahsyar → dua ruang Hisab → Mizan → Shirath → rumah sakit → penutup → kredit → disclaimer → kembali ke menu. */
async function run(): Promise<void> {
  guardOrientation();
  const loading = { done: 0 };
  // Phaser diunduh terpisah, jadi entrance tidak menunggunya.
  const ready = import('./boot').then((m) => m.boot((v) => { loading.done = v; }));
  ready.catch(() => {}); // ditangani saat hasilnya ditunggu di bawah

  // Pintasan saat pengembangan: ?menu, ?klub, ?kubur, ?kenangan (atau ?kenangan=3), ?wujud (atau ?wujud=kumal, ?wujud=rapi-sempit, ?wujud=kumal-sempit), ?baats (atau ?baats=kumal), ?mahsyar (atau ?mahsyar=3b, ?mahsyar=2-kumal), ?hisab (atau ?hisab=2, ?hisab=2-kumal, ?hisab=1-campur, ?hisab=2-habis, ?hisab=1-wajib), ?pembuka, atau ?pembuka=3.
  const dev = import.meta.env.DEV ? new URLSearchParams(location.search) : new URLSearchParams();
  const skipTo = ['menu', 'klub', 'kubur', 'kenangan', 'wujud', 'baats', 'mahsyar', 'hisab', 'mizan', 'shirath', 'sakit', 'kredit', 'pembuka'].find((k) => dev.has(k));
  const light = () => document.documentElement.classList.remove('mulai'); // latar putih entrance selesai
  let menu: ReturnType<typeof mainMenu> | null = null;
  const openMenu = async () => { await preloadMenu(); return mainMenu(ready, loading); };

  await landscape();
  if (skipTo) { light(); save.shown = []; } // pintasan selalu memutar pengenalan puzzlenya
  else {
    await putarEntrance.denganCap({
      suara: './assets/audio/intro1.mp3',
      saatGelap: async () => { light(); await preloadMenu(); menu = openMenu(); },
    });
  }
  if (skipTo === 'kredit') { await ready; wakeAudio(); await credits(); await disclaimer(12000); }
  if (skipTo === 'pembuka') {
    const only = Number(dev.get('pembuka'));
    const { barzakh, baats, areas } = await ready;
    wakeAudio();
    for (let i = only || 1; ; i = only || (i % 6) + 1) i === 1 ? await barzakh.showIntro() : i === 2 ? await baats.showIntro() : i === 3 ? await areas[0].showIntro() : await realmIntro(i);
  }
  if (skipTo === 'klub') save.knowsMove = false; // supaya petunjuk geraknya selalu bisa dilihat lewat pintasan ini
  if (skipTo === 'kubur') newGrave();
  if (skipTo === 'kenangan') {
    newGrave(); save.chapter = 'memory'; save.grave = 'wide';
    // Kenangan sebelum nomor yang diminta dianggap sudah lewat.
    (await ready).memories.slice(0, Number(dev.get('kenangan') || 1) - 1).forEach((m) => { save.deeds[m.deed] = 'tried'; });
  }
  if (skipTo === 'wujud') {
    const want = dev.get('wujud') ?? '';
    newGrave(); save.chapter = 'memory'; save.grave = want.includes('sempit') ? 'narrow' : 'wide';
    (await ready).memories.forEach((m) => { save.deeds[m.deed] = want.includes('kumal') ? 'bad' : 'good'; });
  }
  if (skipTo === 'baats') {
    newGrave(); save.chapter = 'baats'; save.grave = 'wide';
    (await ready).memories.forEach((m) => { save.deeds[m.deed] = dev.get('baats') === 'kumal' ? 'bad' : 'good'; });
  }
  if (skipTo === 'mahsyar') {
    const want = dev.get('mahsyar') ?? '';
    newGrave(); save.chapter = 'mahsyar'; save.grave = 'wide'; save.area = Math.max(0, AREAS.findIndex((k) => k === `mahsyar${want.split('-')[0]}`));
    (await ready).memories.forEach((m) => { save.deeds[m.deed] = want.includes('kumal') ? 'bad' : 'good'; });
  }
  if (skipTo === 'hisab') {
    const want = dev.get('hisab') ?? '', mixed = want.includes('campur'), bad = want.includes('kumal'), spent = want.includes('habis'); // habis: hanya punya satu kebaikan
    newGrave(); save.chapter = 'hisab'; save.grave = 'wide'; save.hall = Math.min(HALLS.length, Math.max(1, Number(want.split('-')[0]) || 1)) - 1;
    const talks = Object.values(MANNERS).filter((m) => !(m.optional && want.includes('wajib'))).map((m) => m.id); // wajib: tanpa percakapan opsional
    const ids = [...talks, ...(await ready).memories.flatMap((m) => [`${m.deed}-sikap`, m.deed])];
    ids.forEach((id, i) => { save.deeds[id] = bad || (spent && i > 0) || (mixed && i % 3 === 1) ? 'bad' : 'good'; });
  }
  if (skipTo === 'mizan') {
    // ?mizan = baik, ?mizan=kumal, ?mizan=imbang, ?mizan=campur (ada kebaikan yang sudah diambil dan dosa orang lain)
    const want = dev.get('mizan') ?? '', ids = [...Object.values(MANNERS).map((m) => m.id), ...(await ready).memories.flatMap((m) => [`${m.deed}-sikap`, m.deed])];
    newGrave(); save.chapter = 'mizan'; save.grave = 'wide'; save.deeds = {};
    ids.forEach((id, i) => { save.deeds[id] = want === 'kumal' || (want === 'campur' && i % 3 === 1) ? 'bad' : 'good'; });
    if (want === 'imbang') { for (const id of Object.keys(save.deeds)) if (/sunyi|pulang|telepon|pucat/.test(id)) delete save.deeds[id]; for (const id of ['kenangan-anak', 'kenangan-anak-sikap', 'kenangan-bos', 'kenangan-ibu']) save.deeds[id] = 'bad'; }
    if (want === 'campur') save.lost = save.burden = 2;
    if (want === 'kumal') save.burden = 3;
  }
  if (skipTo === 'shirath' || skipTo === 'sakit') {
    // ?shirath = sampai, ?shirath=imbang = sampai dengan berat, ?shirath=kumal = jatuh; ?sakit langsung ke rumah sakit
    const want = dev.get(skipTo) ?? '';
    newGrave(); save.chapter = 'shirath'; save.grave = 'wide'; save.mizan = want === 'kumal' ? 'bad' : want === 'imbang' ? 'even' : 'good';
    (await ready).memories.forEach((m) => { save.deeds[m.deed] = want ? 'bad' : 'good'; });
  }
  let skip = skipTo === 'klub' ? 'new' as const : skipTo === 'kubur' || skipTo === 'kenangan' || skipTo === 'wujud' || skipTo === 'baats' || skipTo === 'mahsyar' || skipTo === 'hisab' || skipTo === 'mizan' || skipTo === 'shirath' || skipTo === 'sakit' ? 'resume' as const : null;
  for (;;) {
    const how = skip ?? await (menu ?? openMenu());
    menu = skip = null;
    const { club, barzakh, memories, baats, areas, halls, mizan, shirath, hospital } = await ready;
    wakeAudio();
    if (how === 'new') {
      if (!skipTo || skipTo === 'menu') await disclaimer();
      newGame();
      if (await club.play() === 'menu') continue;
      save.chapter = 'grave'; persist();
    }
    if (save.chapter === 'grave' && await barzakh.play() === 'menu') continue; // pembuka alamnya bagian dari adegannya
    if (save.chapter === 'memory') {
      let left = false;
      tone(true);
      // Yang sudah dimainkan tidak diulang, jadi permainan dilanjutkan dari kenangan berikutnya.
      for (const m of memories) if (!left && !save.deeds[m.deed]) left = await m.play() === 'menu';
      if (!left) left = await barzakh.showForm() === 'menu';
      tone(false);
      if (left) continue;
      save.chapter = 'baats'; persist();
    }
    if (save.chapter === 'baats') {
      if (await baats.play() === 'menu') continue;
      save.chapter = 'mahsyar'; save.area = 0; persist();
    }
    let away = false;
    // Area yang sudah dilewati tidak diulang.
    while (!away && save.chapter === 'mahsyar' && save.area < areas.length) {
      away = await areas[save.area]!.play() === 'menu';
      if (!away) { save.area = save.area + 1; persist(); }
    }
    if (away) continue;
    if (save.chapter === 'mahsyar') { save.chapter = 'hisab'; save.area = save.hall = 0; persist(); }
    while (!away && save.chapter === 'hisab' && save.hall < halls.length) {
      away = await halls[save.hall]!.play() === 'menu';
      if (!away) { save.hall = save.hall + 1; persist(); }
    }
    if (away) continue;
    if (save.chapter === 'hisab') { save.chapter = 'mizan'; save.hall = 0; persist(); }
    if (save.chapter === 'mizan') {
      if (await mizan.play() === 'menu') continue;
      save.chapter = 'shirath'; persist();
    }
    if (skipTo !== 'sakit' && await shirath.play() === 'menu') { tone(false); continue; }
    if (await hospital.play() === 'menu') continue;
    save.chapter = null; persist(); // ceritanya tamat, jadi menu menawarkan mulai dari awal
    preloadCredits();
    await ending(LESSON);
    await credits();
    await disclaimer(12000); // lagunya terus berulang sampai menu memutar musiknya sendiri
  }
}

run().catch((e: unknown) => { console.error(e); failScreen(); });
