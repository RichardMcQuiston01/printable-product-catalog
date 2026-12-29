import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// GitHub Pages serves from /<repo>/, so the workflow sets DEMO_BASE.
export default defineConfig({
  base: process.env['DEMO_BASE'] ?? '/',
  plugins: [react()],
  resolve: {
    // The linked package resolves react from the repo root; one copy only.
    dedupe: ['react', 'react-dom'],
  },
  server: {
    // The demo reads the fictional sample catalogs from ../examples.
    fs: { allow: ['..'] },
  },
});
