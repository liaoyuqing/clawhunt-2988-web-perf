import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { extname, join, resolve } from 'node:path';

/**
 * 构建产物预算检查：在没有浏览器时也能验证「路由级拆分 / 图表库按需 / WebP / 字体子集」是否真的生效。
 * 用法：node tools/check-budget.mjs（需先执行 npm run build）
 */
const ROOT = resolve(import.meta.dirname, '..');
const dist = (app) => join(ROOT, 'apps', app, 'dist');

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function sizeOf(file) {
  const buf = readFileSync(file);
  const ext = extname(file);
  const gz = ['.js', '.css', '.html'].includes(ext) ? gzipSync(buf).length : buf.length;
  return { raw: buf.length, gzip: gz };
}

function jsEntry(app) {
  const files = walk(dist(app)).filter((f) => extname(f) === '.js');
  const entries = files.filter((f) => /index-.*\.js$/.test(f));
  return { files, entry: entries.sort((a, b) => sizeOf(b).gzip - sizeOf(a).gzip)[0] };
}

const checks = [];
function check(name, pass, detail) {
  checks.push({ name, pass, detail });
}

for (const app of ['baseline', 'optimized']) {
  if (!existsSync(dist(app))) {
    console.error('缺少构建产物：' + dist(app) + '，请先执行 npm run build');
    process.exit(2);
  }
}

const base = jsEntry('baseline');
const opt = jsEntry('optimized');
const baseEntry = sizeOf(base.entry);
const optEntry = sizeOf(opt.entry);

check('optimized 入口 JS 已拆分（gzip < 80KB）', optEntry.gzip < 80 * 1024, 'gzip=' + Math.round(optEntry.gzip / 1024) + 'KB');
check('baseline 为单包（gzip > 300KB）', baseEntry.gzip > 300 * 1024, 'gzip=' + Math.round(baseEntry.gzip / 1024) + 'KB');
check('optimized 存在 4 个路由 chunk', opt.files.filter((f) => /(Workbench|Members|Cockpit|Site)-/.test(f)).length === 4, opt.files.filter((f) => /(Workbench|Members|Cockpit|Site)-/.test(f)).map((f) => f.split(/[\\/]/).pop()).join(','));
const chartChunk = opt.files.find((f) => /(ChartPanel|Cockpit)-/.test(f));
check('图表库单独成 chunk（> 100KB gzip，不与路由共享）', !!chartChunk && sizeOf(chartChunk).gzip > 100 * 1024, chartChunk ? chartChunk.split(/[\\/]/).pop() + ' ' + Math.round(sizeOf(chartChunk).gzip / 1024) + 'KB gzip' : 'missing');
const cockpitRoute = opt.files.find((f) => /[\\/]Cockpit-/.test(f) && !/ChartPanel/.test(f));
check('驾驶舱页面主体 chunk 不含图表库（< 40KB gzip）', !!cockpitRoute && sizeOf(cockpitRoute).gzip < 40 * 1024, cockpitRoute ? cockpitRoute.split(/[\\/]/).pop() + ' ' + Math.round(sizeOf(cockpitRoute).gzip / 1024) + 'KB gzip' : 'missing');

const webps = walk(join(ROOT, 'apps', 'optimized', 'public')).filter((f) => extname(f) === '.webp');
const pngs = walk(join(ROOT, 'apps', 'baseline', 'public')).filter((f) => extname(f) === '.png');
const sum = (files) => files.reduce((s, f) => s + statSync(f).size, 0);
check('优化后图片均为 WebP 且与 PNG 一一对应', webps.length === pngs.length && webps.length >= 4, webps.length + ' 个 webp / ' + pngs.length + ' 个 png');
check('WebP 总体积下降到 PNG 的 1/5 以下', sum(webps) * 5 < sum(pngs), 'webp=' + Math.round(sum(webps) / 1024) + 'KB png=' + Math.round(sum(pngs) / 1024) + 'KB');

const fullFont = join(ROOT, 'apps', 'baseline', 'public', 'assets', 'fonts', 'noto-sans-sc-full.woff2');
const subsetFont = join(ROOT, 'apps', 'optimized', 'public', 'assets', 'fonts', 'noto-sans-sc-subset.woff2');
check('字体子集体积小于整包 1/4', statSync(subsetFont).size * 4 < statSync(fullFont).size, 'subset=' + Math.round(statSync(subsetFont).size / 1024) + 'KB full=' + Math.round(statSync(fullFont).size / 1024) + 'KB');

const siteSrc = readFileSync(join(ROOT, 'apps', 'optimized', 'src', 'pages', 'Site.tsx'), 'utf8');
check('官网首页图片使用懒加载', siteSrc.includes('loading="lazy"'), 'loading=lazy 出现 ' + (siteSrc.match(/loading="lazy"/g) || []).length + ' 次');
check('官网首屏图声明了显式宽高', /width=\{1200\}/.test(siteSrc) && /height=\{760\}/.test(siteSrc), 'width/height 成对出现');

const failed = checks.filter((c) => !c.pass);
const width = Math.max(...checks.map((c) => c.name.length));
for (const c of checks) {
  console.log((c.pass ? 'PASS' : 'FAIL') + '  ' + c.name.padEnd(width) + '  ' + c.detail);
}
console.log('');
console.log('预算检查 ' + (checks.length - failed.length) + '/' + checks.length + ' 通过');
process.exit(failed.length === 0 ? 0 : 1);