import { defineConfig } from 'vite';
import { STORE_DIR } from './src/paths.ts';

export default defineConfig({
  root: 'viewer',
  // Photos and fronts are served straight from the store, never copied.
  publicDir: STORE_DIR,
  build: { copyPublicDir: false },
  server: { port: 5940, strictPort: true, fs: { allow: ['..'] } },
});
