/** Teka-teki arus manusia: tanah lapang yang dihubungkan arus satu arah. Aturannya murni, tanpa gambar, supaya bisa diuji selalu punya jalan keluar. */
export type Dir = 'R' | 'L' | 'U' | 'D';
export const STEP: Record<Dir, readonly [number, number]> = { R: [1, 0], L: [-1, 0], U: [0, -1], D: [0, 1] };
export interface Flow { cols: number; rows: number; /** `kolom,baris` lalu arah arus keluarnya. */ out: Record<string, string>; start: string; goal: string }

export const cellOf = (k: string): [number, number] => k.split(',').map(Number) as [number, number];
export function next(k: string, d: Dir): string { const [c, r] = cellOf(k), [dc, dr] = STEP[d]; return `${c + dc},${r + dr}`; }
export const outs = (f: Flow, k: string) => [...(f.out[k] ?? '')] as Dir[];

/** Arus yang harus diambil dari satu tanah lapang ke tujuan, atau null kalau tidak sampai. */
export function route(f: Flow, from: string): Dir[] | null {
  const queue: [string, Dir[]][] = [[from, []]], seen = new Set([from]);
  for (const [k, path] of queue) {
    if (k === f.goal) return path;
    for (const d of outs(f, k)) { const to = next(k, d); if (!seen.has(to)) { seen.add(to); queue.push([to, [...path, d]]); } }
  }
  return null;
}
