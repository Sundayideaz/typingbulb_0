import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      // Disable native modules to avoid the @rollup/rollup-win32-x64-msvc error
      context: 'globalThis',
      external: [],
    }
  },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
  resolve: {
    alias: {
      // Add any path aliases if needed
      '@': resolve(__dirname, 'src')
    }
  },
});
