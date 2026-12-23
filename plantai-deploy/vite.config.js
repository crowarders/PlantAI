import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: { __PLANTAI_PREVIEW_DEMO__: JSON.stringify(process.env.VERCEL_ENV === 'preview') },
  build: { outDir: 'dist' }
});
