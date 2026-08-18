import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

// `@` maps to ./src and MUST mirror the "@/*" path in tsconfig.json so the
// same imports resolve identically at build/runtime (Vite) and type-check
// (tsc). @dreamora/shared resolves via the pnpm workspace symlink to its
// built dist — no alias needed here.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5173,
  },
});
