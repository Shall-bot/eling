declare const __VERSI__: string;
/** Penanda versi di alamat aset, supaya browser tidak memakai gambar atau musik lama setelah game diperbarui. */
export const V = `?v=${import.meta.env.DEV ? Date.now() : __VERSI__}`;
