import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' so the built app works when opened from any path
export default defineConfig({
  base: './',
  plugins: [react()],
});
