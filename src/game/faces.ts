import type Phaser from 'phaser';
import { WAJAH, type Rasa } from '../content/wajah';

type Face = Phaser.GameObjects.Sprite | Phaser.GameObjects.Image;
/** Saat kedip berikutnya tiap orang, dalam milidetik waktu adegan. */
const next = new WeakMap<Face, number>();
const SHUT = 120;

/** Nomor bingkai menurut lembar aslinya, tanpa kedip dan rasa. */
export const plain = (s: Face): number => Number(s.frame.name) % (WAJAH[s.texture.key]?.n ?? Infinity);

/** Semua orang di adegan berkedip sendiri-sendiri, dan wajahnya mengikuti rasanya: `rasa` pada gambarnya, atau suasana tempatnya. */
export function faces(scene: Phaser.Scene, time: number, air: Rasa): void {
  for (const o of scene.children.list) {
    const s = o as Face, sheet = s.texture && WAJAH[s.texture.key];
    if (!sheet || !s.visible) continue;
    let at = next.get(s);
    if (at === undefined || time - at > 9000) next.set(s, (at = time + Math.random() * 4200));
    const shut = time >= at && time < at + SHUT;
    if (time >= at + SHUT) next.set(s, time + (Math.random() < 0.16 ? 150 : 2300 + Math.random() * 3600)); // kadang dua kali beruntun
    const mood = Math.max(0, sheet.rasa.indexOf((s.getData('rasa') as Rasa | undefined) ?? air)), want = plain(s) + (mood * 2 + Number(shut)) * sheet.n;
    if (Number(s.frame.name) !== want) s.setFrame(want);
  }
}
