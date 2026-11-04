import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// En CI (GitHub Pages), le site vit sous /<nom-du-depot>/ : VITE_BASE le fournit.
export default defineConfig({
  base: process.env.VITE_BASE || '/',
  plugins: [react()],
});
