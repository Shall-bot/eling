import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { defineConfig } from 'vite';

/** Gambar yang hanya bahan untuk tools/, tidak dipakai game. */
const UNUSED = /^(samping\d+|bondowoso)\.png$/;

export default defineConfig({
  // Jalur relatif supaya bisa dipasang di itch.io maupun subfolder domain.
  base: './',
  define: { __VERSI__: JSON.stringify(Date.now().toString(36)) },
  plugins: [{
    // Gambar atau musik di public/ yang berubah ikut memuat ulang halaman yang sedang terbuka.
    name: 'muat-ulang-aset',
    configureServer(server) {
      server.watcher.on('change', (file) => { if (/[\\/]public[\\/]/.test(file)) server.ws.send({ type: 'full-reload' }); });
    },
  }, {
    // Di situs jadi, PNG diganti WebP lossless yang pikselnya sama persis (tools/padatkan.py).
    name: 'gambar-ringan',
    apply: 'build',
    closeBundle() {
      const list = JSON.parse(readFileSync('ringan/daftar.json', 'utf8')) as Record<string, string>, dir = 'dist/assets/gt/';
      for (const f of readdirSync(dir).filter((n) => n.endsWith('.png'))) {
        if (!UNUSED.test(f)) {
          if (list[f] !== createHash('sha1').update(readFileSync(dir + f)).digest('hex')) throw new Error(`${f} berubah: jalankan dulu "python tools/padatkan.py"`);
          copyFileSync(`ringan/gt/${f.replace('.png', '.webp')}`, dir + f.replace('.png', '.webp'));
        }
        rmSync(dir + f);
      }
      for (const f of readdirSync('dist/assets').filter((n) => /\.(js|css)$/.test(n))) {
        const at = `dist/assets/${f}`, text = readFileSync(at, 'utf8');
        writeFileSync(at, text.replace(/(gt\/(?:[\w-]|\$\{[^}]*\})+)\.png/g, '$1.webp'));
      }
    },
  }],
  server: { port: 5183, strictPort: true },
  build: { chunkSizeWarningLimit: 1800 },
});
