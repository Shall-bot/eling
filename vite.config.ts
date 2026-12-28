import { defineConfig } from 'vite';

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
  }],
  server: { port: 5183, strictPort: true },
  build: { chunkSizeWarningLimit: 1800 },
});
