import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { applyCatalogHtml } from './src/catalog.js';

export default defineConfig({
  plugins: [
    react(),
    { name: 'catalog-html', transformIndexHtml: applyCatalogHtml },
  ],
  build: { outDir: 'dist' }
});
