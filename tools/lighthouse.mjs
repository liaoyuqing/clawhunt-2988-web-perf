import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * 对四个页面 × 优化前后各跑一次 Lighthouse（移动端默认预设），
 * 报告写入 docs/lighthouse/{before,after}/，并汇总关键指标到 summary.json。
 *
 * 用法：node tools/lighthouse.mjs [--url-base http://<别名>:4173]
 * 依赖：本仓库 devDependencies 已包含 lighthouse 13.x，直接调用本地 CLI，无需联网安装。
 * 环境变量：CHROME_PATH 指定浏览器可执行文件（缺省交给 Lighthouse 自行探测）。
 */
const ROOT = resolve(import.meta.dirname, '..');
const argv = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = argv.indexOf(name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const urlBase = getArg('--url-base', 'http://' + (process.env.PERF_HOST || 'lvh.me') + ':' + (process.env.PERF_PORT || '4173'));
const outRoot = join(ROOT, 'docs', 'lighthouse');

const PAGES = [
  { slug: 'workbench', path: '/' },
  { slug: 'members', path: '/members' },
  { slug: 'cockpit', path: '/cockpit' },
  { slug: 'site', path: '/site' },
];
const VARIANTS = [
  { slug: 'before', prefix: '/before' },
  { slug: 'after', prefix: '/after' },
];

const METRIC_KEYS = ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index', 'interactive'];

const LH_CLI = join(ROOT, 'node_modules', 'lighthouse', 'cli', 'index.js');

function runOne(url, outBase) {
  const args = [
    url,
    '--quiet',
    '--output=json',
    '--output=html',
    '--output-path=' + outBase,
    '--only-categories=performance',
    '--form-factor=mobile',
    '--screenEmulation.mobile',
    '--chrome-flags=--headless=new --no-sandbox --disable-gpu --disable-dev-shm-usage',
    '--max-wait-for-load=45000',
  ];
  if (!existsSync(LH_CLI)) {
    throw new Error('未找到本地 lighthouse CLI，请先执行 npm install');
  }
  execFileSync(process.execPath, [LH_CLI, ...args], {
    stdio: 'inherit',
    cwd: ROOT,
    env: { ...process.env },
  });
}

const summary = { generatedAt: new Date().toISOString(), urlBase, runs: [] };

for (const variant of VARIANTS) {
  mkdirSync(join(outRoot, variant.slug), { recursive: true });
  for (const page of PAGES) {
    const url = urlBase + variant.prefix + page.path;
    const outBase = join(outRoot, variant.slug, page.slug);
    const started = Date.now();
    process.stdout.write('\n=== lighthouse ' + variant.slug + ' ' + page.slug + ' ' + url + ' ===\n');
    runOne(url, outBase);
    const report = JSON.parse(readFileSync(outBase + '.report.json', 'utf8'));
    const audits = report.audits || {};
    const metrics = {};
    for (const key of METRIC_KEYS) {
      metrics[key] = audits[key]?.displayValue ?? null;
    }
    const totals = report.audits['total-byte-weight'];
    summary.runs.push({
      variant: variant.slug,
      page: page.slug,
      url,
      performanceScore: Math.round((report.categories?.performance?.score ?? 0) * 100),
      fcp: metrics['first-contentful-paint'],
      lcp: metrics['largest-contentful-paint'],
      tbt: metrics['total-blocking-time'],
      cls: metrics['cumulative-layout-shift'],
      speedIndex: metrics['speed-index'],
      tti: metrics['interactive'],
      totalByteWeight: totals?.displayValue ?? null,
      reportHtml: 'docs/lighthouse/' + variant.slug + '/' + page.slug + '.report.html',
      reportJson: 'docs/lighthouse/' + variant.slug + '/' + page.slug + '.report.json',
      durationSeconds: Math.round((Date.now() - started) / 1000),
    });
    process.stdout.write('score=' + summary.runs.at(-1).performanceScore + ' lcp=' + metrics['largest-contentful-paint'] + '\n');
  }
}

writeFileSync(join(outRoot, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');

const lines = ['variant,page,score,lcp,tbt,cls,speed-index,total-bytes'];
for (const r of summary.runs) {
  lines.push([r.variant, r.page, r.performanceScore, r.lcp, r.tbt, r.cls, r.speedIndex, r.totalByteWeight].join(','));
}
writeFileSync(join(outRoot, 'summary.csv'), lines.join('\n') + '\n', 'utf8');
process.stdout.write('\n' + lines.join('\n') + '\n');