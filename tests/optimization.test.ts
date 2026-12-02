import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(process.cwd());
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');

describe('优化改动静态校验', () => {
  it('优化后使用路由级动态 import', () => {
    const app = read('apps/optimized/src/App.tsx');
    expect(app.match(/lazy\(\(\) => import/g)).toHaveLength(4);
    expect(app).toContain('Suspense');
  });

  it('优化前是同步引入四个页面', () => {
    const app = read('apps/baseline/src/App.tsx');
    expect(app).not.toContain('lazy(');
    expect(app.match(/from '\.\/pages\//g)).toHaveLength(4);
  });

  it('图表库按需注册，只引入三种图表', () => {
    const reg = read('apps/optimized/src/charts/register.ts');
    expect(reg).toContain("from 'echarts/core'");
    expect(reg).toContain('LineChart');
    expect(reg).toContain('BarChart');
    expect(reg).toContain('PieChart');
    expect(reg).not.toMatch(/from 'echarts';/);
  });

  it('优化前整包引入图表库', () => {
    expect(read('apps/baseline/src/pages/Cockpit.tsx')).toContain("import * as echarts from 'echarts'");
  });

  it('优化后图片为 WebP 且声明尺寸', () => {
    const site = read('apps/optimized/src/pages/Site.tsx');
    expect(site).toContain(".webp");
    expect(site).toContain('width={1200}');
    expect(site).toContain('loading="lazy"');
    expect(site).not.toContain("assets/hero.png");
  });

  it('优化前图片为 PNG 且未懒加载', () => {
    const site = read('apps/baseline/src/pages/Site.tsx');
    expect(site).toContain('hero.png');
    expect(site).not.toContain('loading="lazy"');
  });

  it('优化后预加载字体子集', () => {
    const html = read('apps/optimized/index.html');
    expect(html).toContain('noto-sans-sc-subset.woff2');
    expect(html).toContain('as="font"');
  });

  it('会员商标图使用 WebP 并懒加载', () => {
    const members = read('apps/optimized/src/pages/Members.tsx');
    expect(members).toContain('.webp');
    expect(members).toContain('loading="lazy"');
    expect(members).toContain('width={32}');
  });

  it('会员商标图在优化前为 PNG 且无懒加载', () => {
    const members = read('apps/baseline/src/pages/Members.tsx');
    expect(members).toContain('.png');
    expect(members).not.toContain('loading="lazy"');
  });
});