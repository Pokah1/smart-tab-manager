import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import { copyFileSync, mkdirSync } from 'fs';
import { fileURLToPath } from 'url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
// Plugin that copies manifest.json + icons into dist after every build
function copyExtensionFiles() {
  return {
    name: 'copy-extension-files',
    closeBundle() {
      // manifest.json
      copyFileSync('manifest.json', 'dist/manifest.json');

      // icons
      mkdirSync('dist/public/icons', { recursive: true });
      ['icon16.png', 'icon48.png', 'icon128.png'].forEach(f => {
        copyFileSync(`public/icons/${f}`, `dist/public/icons/${f}`);
      });

      // blocked page static assets
      mkdirSync('dist/src/blocked', { recursive: true });
      copyFileSync('src/blocked/rules.json', 'dist/src/blocked/rules.json');

      console.log('Extension files copied to dist/');
    },
  };
}

export default defineConfig({
  plugins: [react(), copyExtensionFiles()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        popup:             resolve(__dirname, 'src/popup/popup.html'),
        options:           resolve(__dirname, 'src/options/options.html'),
        blocked:           resolve(__dirname, 'src/blocked/blocked.html'),
        'service-worker':  resolve(__dirname, 'src/background/service-worker.js'),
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