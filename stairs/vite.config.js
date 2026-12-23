import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// One file, committed to js/: GitHub Pages and the phone app serve it as it is.
export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: { target: 'es2022', outDir: '../js', emptyOutDir: false, copyPublicDir: false, minify: 'oxc', chunkSizeWarningLimit: 1500, lib: { entry: 'src/index.tsx', formats: ['es'], fileName: () => 'stairs.js' } },
});
