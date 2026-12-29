import { applyLens, lens } from './game/view';
import Phaser from 'phaser';
import { initAudio } from './core/audio';
import { upright } from './core/orient';
import { BaatsScene } from './scenes/baats';
import { BarzakhScene } from './scenes/barzakh';
import { ClubScene } from './scenes/club';
import { Beam1, Beam2, Crowd1, Crowd2, GroupScene, SweatScene, type CrowdScene } from './scenes/mahsyar';
import { Hisab1, Hisab2 } from './scenes/hisab';
import { MizanScene } from './scenes/mizan';
import { HospitalScene } from './scenes/rumahsakit';
import { ShirathScene } from './scenes/shirath';
import { AREAS, HALLS } from './core/store';
import type { Padang } from './scenes/padang';
import type { Memory } from './game/memory';
import type { World } from './game/world';
import { BossScene, ChildScene, MotherScene, NeighbourScene } from './scenes/kenangan';

export interface Scenes { club: ClubScene; barzakh: BarzakhScene; /** Menurut urutan mainnya. */ memories: Memory[]; baats: BaatsScene; /** Area dan level Mahsyar menurut urutannya. */ areas: [CrowdScene, ...Padang[]]; /** Ruang kitab, lalu penagihan dan penerimaan kitab. */ halls: World[]; mizan: MizanScene; shirath: ShirathScene; hospital: HospitalScene }
const MEMORIES = ['tetangga', 'anak', 'bos', 'ibu'] as const;

declare const __VERSI__: string;
// Penanda versi di alamat aset, supaya browser tidak memakai gambar atau musik lama setelah game diperbarui.
const V = `?v=${import.meta.env.DEV ? Date.now() : __VERSI__}`;

/** Selama HP dipegang tegak, gambar dan suara game berhenti di tempat. */
function freeze(game: Phaser.Game): void {
  const audio = (game.sound as Phaser.Sound.WebAudioSoundManager).context as AudioContext | undefined;
  let held = false;
  const sync = () => {
    if (upright.matches === held) return;
    held = upright.matches;
    if (held) { game.loop.sleep(); void audio?.suspend(); } else { game.loop.wake(); void audio?.resume(); }
  };
  upright.addEventListener('change', sync);
  sync();
}

/** Muat semua aset dan siapkan adegan. Dijalankan di belakang entrance dan menu, jadi pemain jarang menunggu. */
export function boot(progress: (done: number) => void): Promise<Scenes> {
  return new Promise((ready, fail) => {
    class BootScene extends Phaser.Scene {
      constructor() { super('boot'); }

      preload(): void {
        this.load.setPath('./assets');
        this.load.on('progress', progress);
        for (const k of ['klub', 'makam', 'terang', 'liang', 'tanah', 'malaikat', 'k-kampung', 'k-hujan', 'k-kantor', 'k-rumah', 'peti', 'genteng', 'kertas', 'obat', 'baats', 'sujud-pose', 'tripod', 'padang', 'sungai1', 'sungai2', 'matahari', 'kristal', 'kitab-hijau', 'kitab-biru', 'kitab-ungu', 'kitab-emas', 'hisab1', 'hisab2', 'kitab', 'kitab-besar', 'lembaran', 'mizan', 'mizan-palang', 'mizan-piring', 'mizan-tiang', 'mizan-pilar', 'tungku', 'rak660', 'rak420', 'rak360', 'rak320', 'rak300', 'rak210', 'sekat', 'hembus', 'cahaya-api', 'batu-dorong', 'tiang-api', 's-langit', 's-jurang', 's-bilah', 's-tepi', 's-ujung', 's-api', 'rumahsakit']) this.load.image(k, `gt/${k}.png${V}`);
        for (const k of ['asep', 'teman', 'bartender', 'dj', 'tamu1', 'tamu2', 'tamu3', 'tamu4', 'tamu5', 'tamu6', 'sosok', 'amal-rapi', 'amal-kumal', 'kakek', 'anak', 'bos', 'ibu', 'asep-putih', 'menoleh', 'ihram', 'sujud', 'uang', 'mushaf', 'doa', 'peminum', 'hp', 'makanan', 'tengkar1', 'tengkar2', 'joget', 'judi', 'setang', 'selfie', 'teman-putih', 'ibu-putih', 'bartender-putih', 'tamu1-putih', 'tamu3-putih', 'tamu5-putih', 'tamu6-putih', 'kakek-putih', 'anak-putih', 'bos-putih', 'umat', 'selamat', 'gentar', 'suster', 'ibu-samping', 'suster-samping', ...Array.from({ length: 12 }, (_, i) => `bangkit${i + 1}`)]) {
          this.load.spritesheet(k, `gt/${k}.png${V}`, { frameWidth: 40, frameHeight: 50 });
        }
        for (const [k, frameWidth, frameHeight] of [['batu', 34, 32], ['keringat', 40, 14], ['pintu', 42, 122], ['kipas', 47, 59], ['obor-tangan', 36, 40], ['tiang-hisab', 44, 64], ['cermin', 52, 50], ['pelita', 52, 58], ['api1', 170, 53], ['api2', 218, 68], ['api3', 266, 83], ['altar-kitab', 212, 130], ['saksi', 30, 30], ['pijar', 14, 14], ['bola', 28, 28], ['s-kuda', 122, 94], ['s-burung', 22, 20], ['s-petir', 130, 256], ['s-kilat', 340, 56], ['s-angin', 210, 84], ['s-angin-belakang', 210, 84]] as const) this.load.spritesheet(k, `gt/${k}.png${V}`, { frameWidth, frameHeight });
        this.load.spritesheet('api', `gt/api.png${V}`, { frameWidth: 14, frameHeight: 22 });
        for (const [k, frameWidth, frameHeight] of [['labirin', 1280, 54], ['tombol', 44, 44], ['gerbang', 88, 98]] as const) this.load.spritesheet(k, `gt/${k}.png${V}`, { frameWidth, frameHeight });
        this.load.spritesheet('timbun', `gt/timbun.png${V}`, { frameWidth: 64, frameHeight: 21 });
        this.load.spritesheet('tunas', `gt/tunas.png${V}`, { frameWidth: 16, frameHeight: 14 });
        this.load.spritesheet('minum', `gt/minum.png${V}`, { frameWidth: 56, frameHeight: 50 });
        this.load.image('ajakan', `gt/ajakan.png${V}`);
        for (const k of ['kakek', 'anak']) this.load.spritesheet(`jalan-${k}`, `gt/jalan-${k}.png${V}`, { frameWidth: 40, frameHeight: 50 });
        this.load.spritesheet('terjun-asep', `gt/terjun.png${V}`, { frameWidth: 48, frameHeight: 60 });
        this.load.spritesheet('dorong', `gt/dorong.png${V}`, { frameWidth: 40, frameHeight: 50 });
        this.load.spritesheet('gelas', `gt/gelas.png${V}`, { frameWidth: 7, frameHeight: 12 });
        for (const k of ['tamat', 'logo', 'menu', 'club', 'tiit', 'grave', 'lapang', 'detak', 'salah', 'rapi', 'kumal', 'geser', 'cebur', 'hujan', 'baats', 'sangkakala', 'sangkakala1', 'rekah', 'mahsyar', 'terik', 'bening', 'nyala', 'kobar', 'hisab', 'lembar', 'bisik', 'bisu', 'ambil', 'noda', 'mizan', 'taruh', 'miring', 'shirath', 'pulang', 'jatuh', 'terjun', 'neraka', 'kuda', 'api', 'bip', 'dialog', 'click']) this.load.audio(k, `audio/${k}.mp3${V}`);
      }

      async create(): Promise<void> {
        if (this.load.totalFailed > 0) return fail(new Error('aset gagal dimuat'));
        await document.fonts.load('700 20px "Alegreya Sans"').catch(() => {});
        const club = this.scene.get('club') as ClubScene;
        const barzakh = this.scene.get('barzakh') as BarzakhScene;
        const memories = MEMORIES.map((k) => this.scene.get(k) as Memory);
        const baats = this.scene.get('baats') as BaatsScene;
        const areas = AREAS.map((k) => this.scene.get(k)) as Scenes['areas'];
        const halls = HALLS.map((k) => this.scene.get(k) as World);
        const mizan = this.scene.get('mizan') as MizanScene;
        const shirath = this.scene.get('shirath') as ShirathScene, hospital = this.scene.get('sakit') as HospitalScene;
        await Promise.all([club, barzakh, ...memories, baats, ...areas, ...halls, mizan, shirath, hospital].map((s) => new Promise<void>((done) => { s.built = done; this.scene.launch(s); })));
        ready({ club, barzakh, memories, baats, areas, halls, mizan, shirath, hospital });
        freeze(this.game);
        this.scene.stop();
      }
    }

    const first = lens(); // ukuran kanvas dan pembesarannya diatur di game/view.ts
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: 'game',
      backgroundColor: '#0a0716',
      pixelArt: true,
      scale: { mode: Phaser.Scale.NONE, width: first.width, height: first.height, zoom: innerWidth / first.width },
      input: { keyboard: false, mouse: false, touch: false }, // semua masukan lewat src/game/input.ts
      scene: [BootScene, ClubScene, BarzakhScene, NeighbourScene, ChildScene, BossScene, MotherScene, BaatsScene, Crowd1, Crowd2, SweatScene, Beam1, Beam2, GroupScene, Hisab1, Hisab2, MizanScene, ShirathScene, HospitalScene],
    });
    addEventListener('resize', () => applyLens(game.scale));
    initAudio(game);
    if (import.meta.env.DEV) Object.assign(window, { game });
  });
}
