import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));

function copyExtensionFiles() {
  return {
    name: 'copy-extension-files',
    closeBundle() {
      // manifest.json must be at dist root
      copyFileSync('manifest.json', 'dist/manifest.json');

      // icons
      mkdirSync('dist/public/icons', { recursive: true });
      for (const f of ['icon16.png', 'icon48.png', 'icon128.png']) {
        copyFileSync(`public/icons/${f}`, `dist/public/icons/${f}`);
      }

      // blocked.html — lives in public/, Vite already copies it BUT
      // we also ensure the static rules.json is there
      mkdirSync('dist/src/blocked', { recursive: true });
      copyFileSync('src/blocked/rules.json', 'dist/src/blocked/rules.json');

      console.log('[copy-extension-files] manifest.json + icons + rules.json copied to dist/');
    },
  };
}

export default defineConfig({
  plugins: [react(), copyExtensionFiles()],
  publicDir: 'public', // Vite copies public/ → dist/ automatically (blocked.html ends up at dist/blocked.html)
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup:            resolve(__dirname, 'src/popup/popup.html'),
        options:          resolve(__dirname, 'src/options/options.html'),
        'service-worker': resolve(__dirname, 'src/background/service-worker.js'),
      },
      output: {
        entryFileNames: (chunk) => {
          if (chunk.name === 'service-worker') return 'src/background/service-worker.js';
          return 'assets/[name]-[hash].js';
        },
        chunkFileNames:  'assets/[name]-[hash].js',
        assetFileNames:  'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    alias: { '@shared': resolve(__dirname, 'src/shared') },
  },
});
