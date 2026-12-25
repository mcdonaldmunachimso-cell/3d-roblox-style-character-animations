import { defineConfig } from 'vite';
import { resolve } from 'node:path';
// base './' so the built site works from any folder (and as a published artifact)
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb'],
  build: {
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 10000,
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), short: resolve(import.meta.dirname, 'short.html'), story: resolve(import.meta.dirname, 'story.html'), story2: resolve(import.meta.dirname, 'story2.html'), story3: resolve(import.meta.dirname, 'story3.html'), notalone: resolve(import.meta.dirname, 'notalone.html'), crazy: resolve(import.meta.dirname, 'crazy.html'), war: resolve(import.meta.dirname, 'war.html'), fall: resolve(import.meta.dirname, 'fall.html'), plane: resolve(import.meta.dirname, 'plane.html'), single: resolve(import.meta.dirname, 'single.html'), naija: resolve(import.meta.dirname, 'naija.html'), allies: resolve(import.meta.dirname, 'allies.html'), allies2: resolve(import.meta.dirname, 'allies2.html'), horror: resolve(import.meta.dirname, 'horror.html'), pizza: resolve(import.meta.dirname, 'pizza.html'), pizza2: resolve(import.meta.dirname, 'pizza2.html') } },
  },
});
