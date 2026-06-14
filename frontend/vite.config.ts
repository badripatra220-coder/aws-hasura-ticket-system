import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': { target: process.env.AUTH_UPSTREAM ?? 'http://localhost:3001', changeOrigin: true },
      '/v1/graphql': { target: process.env.HASURA_UPSTREAM ?? 'http://localhost:8080', changeOrigin: true },
    },
  },
  build: {
    sourcemap: false,
    target: 'es2022',
    chunkSizeWarningLimit: 750,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './test/setup.ts',
  },
});
