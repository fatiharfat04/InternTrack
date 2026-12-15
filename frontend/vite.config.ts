import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig } from 'vite';

// Frontend SPA InternTrack (React + TypeScript).
// Proxy /api dan /sanctum ke Laravel agar SPA dan API berada pada origin yang
// sama (localhost:5173). Dengan begitu cookie sesi Sanctum dan header
// X-XSRF-TOKEN bekerja tanpa konfigurasi CORS lintas origin.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname),
    },
  },
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: false,
      },
      '/sanctum': {
        target: 'http://localhost:8000',
        changeOrigin: false,
      },
    },
  },
});
