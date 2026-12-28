/**
 * Teka-teki cahaya: berkas lurus dibelokkan batu geode yang bisa diputar. Aturannya murni, tanpa gambar.
 * Peta: 'a' 'b' 'c' 'd' geode yang bukaannya menghadap atas, kanan, bawah, kiri;
 * '#' batu, 'o' kristal kecil yang harus dilewati, '.' kosong.
 */
export interface Light { map: string[]; /** Asal cahaya di tepi kiri, berjalan ke kanan. */ from: number; /** Baris tepi kanan yang harus dikenai. */ to: number }
export interface Ray { path: [number, number][]; lit: Set<string>; done: boolean; /** Berhenti di batu. */ blocked: boolean }

const FACES = 'abcd';
const WAYS: [number, number][] = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/** Dari mana pun datangnya, cahayanya keluar lewat bukaan geodenya; yang datang tepat dari depannya memantul balik. */
export const facing = (face: string): [number, number] => WAYS[FACES.indexOf(face)]!;

export function trace(l: Light, map: readonly string[] = l.map): Ray {
  const cols = map[0]!.length, rows = map.length, path: [number, number][] = [[-1, l.from]], lit = new Set<string>(), seen = new Set<string>();
  let c = -1, r = l.from, dc = 1, dr = 0, blocked = false;
  for (let n = 0; n < 400; n++) {
    c += dc; r += dr; path.push([c, r]);
    if (c < 0 || r < 0 || c >= cols || r >= rows) break;
    const ch = map[r]![c]!;
    if (ch === 'o') lit.add(`${c},${r}`);
    else if (ch !== '.') {
      if (ch === '#') { blocked = true; break; }
      const from = `${c},${r},${dc},${dr}`;
      if (seen.has(from)) break; // berputar-putar di tempat yang sama
      seen.add(from); [dc, dr] = facing(ch);
    }
  }
  const all = map.join('').split('o').length - 1;
  return { path, lit, done: c === cols && r === l.to && lit.size === all, blocked };
}
/** Seperempat putaran searah jarum jam. */
export const turn = (map: readonly string[], c: number, r: number) => map.map((row, i) => (i === r ? row.slice(0, c) + FACES[(FACES.indexOf(row[c]!) + 1) % 4] + row.slice(c + 1) : row));
export const stones = (map: readonly string[]) => map.flatMap((row, r) => [...row].flatMap((ch, c) => (FACES.includes(ch) ? [[c, r] as [number, number]] : [])));

/** Semua jalur sinar yang menyelesaikan teka-tekinya, masing-masing sebagai putaran yang diperlukan (batu yang sama muncul berulang). */
export function answers(l: Light, map: readonly string[] = l.map): [number, number][][] {
  const cols = map[0]!.length, rows = map.length, all = map.join('').split('o').length - 1, found: [number, number][][] = [];
  // Ikuti sinarnya dari batu ke batu: hanya yang benar-benar dikenai yang perlu dicoba, dan masing-masing sekali.
  const seek = (c: number, r: number, dc: number, dr: number, lit: ReadonlySet<string>, used: ReadonlySet<string>, todo: [number, number][]): void => {
    const now = new Set(lit);
    for (;;) {
      c += dc; r += dr;
      if (c < 0 || r < 0 || c >= cols || r >= rows) { if (c === cols && r === l.to && now.size === all) found.push(todo); return; }
      const ch = map[r]![c]!, k = `${c},${r}`;
      if (ch === 'o') now.add(k);
      else if (ch === '#' || used.has(k)) return;
      else if (ch !== '.') {
        for (let n = 0; n < 4; n++) {
          const [x, y] = WAYS[(FACES.indexOf(ch) + n) % 4]!;
          if (x !== -dc || y !== -dr) seek(c, r, x, y, now, new Set(used).add(k), [...todo, ...Array.from({ length: n }, () => [c, r] as [number, number])]);
        }
        return;
      }
    }
  };
  seek(-1, l.from, 1, 0, new Set(), new Set(), []);
  return found;
}
/** Jawaban paling singkat, atau null kalau tidak ada. */
export const answer = (l: Light, map: readonly string[] = l.map) => answers(l, map).reduce<[number, number][] | null>((a, b) => (a && a.length <= b.length ? a : b), null);
