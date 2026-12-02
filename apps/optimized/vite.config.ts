import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');

export default defineConfig({
  root: here,
  base: '/after/',
  plugins: [react()],
  resolve: {
    alias: { '@shared': resolve(repoRoot, 'packages/shared/src') },
  },
  build: {
    // 优化后版本：单入口 + 路由级动态 import，图表库按需注册，图片 WebP 懒加载，字体子集
    outDir: resolve(here, 'dist'),
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020',
  },
  server: { port: 4174, strictPort: true },
});
