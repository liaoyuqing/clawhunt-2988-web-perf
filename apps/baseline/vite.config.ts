import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');

export default defineConfig({
  root: here,
  base: '/before/',
  plugins: [react()],
  resolve: {
    alias: { '@shared': resolve(repoRoot, 'packages/shared/src') },
  },
  build: {
    // 优化前版本：单入口打包，路由、图表库、图片、字体均未做拆分与按需加载
    outDir: resolve(here, 'dist'),
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020',
  },
  server: { port: 4173, strictPort: true },
});
