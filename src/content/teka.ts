import type { Layout } from '../game/pushing';
/** Dicari dengan tools/cari_teka.ts; tests/yard.test.ts membuktikan keduanya bisa diselesaikan. */
export const LANE: Layout = { from: { c: 1, r: 2 }, to: { c: 12, r: 1 }, map: [
  '....#.###.....',
  '....#oo.......',
  '.....o..o.....',
  '....#..##.....',
  '....#####.....'] };
export const CANAL: Layout = { from: { c: 1, r: 2 }, to: { c: 12, r: 1 }, map: [
  '...#....~~....',
  '...#..o.~~....',
  '...##...~~....',
  '...#.oo.~~....',
  '......##~~....'] };
