import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * 用无头浏览器对四个页面 × 优化前后各截一张 1280×900 的首屏图，作为前后对比截图。
 *
 * 用法：node tools/screenshot.mjs --chrome "<浏览器可执行文件>" [--url-base http://<别名>:4173]
 * 未显式指定时依次探测系统里常见的 Chrome / Edge 安装位置。
 */
const ROOT = resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);

const chrome = getArg('--chrome', CANDIDATES.find((p) => existsSync(p)) || '');
if (!chrome || !existsSync(chrome)) {
  console.error('未找到可用浏览器，请用 --chrome 指定可执行文件路径');
  process.exit(2);
}

const urlBase = getArg('--url-base', 'http://' + (process.env.PERF_HOST || 'lvh.me') + ':' + (process.env.PERF_PORT || '4173'));
const outDir = join(ROOT, 'docs', 'screenshots');
mkdirSync(outDir, { recursive: true });

const PAGES = [
  { slug: 'workbench', path: '/' },
  { slug: 'members', path: '/members' },
  { slug: 'cockpit', path: '/cockpit' },
  { slug: 'site', path: '/site' },
];

for (const variant of [{ slug: 'before', prefix: '/before' }, { slug: 'after', prefix: '/after' }]) {
  for (const page of PAGES) {
    const out = join(outDir, variant.slug + '-' + page.slug + '.png');
    const url = urlBase + variant.prefix + page.path;
    execFileSync(chrome, [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--window-size=1280,900',
      '--virtual-time-budget=8000',
      '--screenshot=' + out,
      url,
    ], { stdio: 'ignore' });
    console.log(variant.slug + ' ' + page.slug + ' -> ' + out);
  }
}
