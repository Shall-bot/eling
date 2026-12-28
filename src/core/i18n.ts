import { persist, save, type Lang } from './store';

/** Setiap teks selalu punya dua bahasa; TypeScript menolak kalau salah satunya hilang. */
export type L = Readonly<Record<Lang, string>>;

export const t = (text: L): string => text[save.settings.lang];

const listeners = new Set<() => void>();

export function onLang(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function setLang(lang: Lang): void {
  save.settings.lang = lang;
  persist();
  document.documentElement.lang = lang;
  listeners.forEach((fn) => fn());
}
