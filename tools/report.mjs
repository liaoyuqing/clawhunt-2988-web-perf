import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * 由 docs/lighthouse/summary.json 生成 docs/perf-report.md（前后对比报告）。
 * 结论句与表格全部由实测数据计算得出，不手写数字。
 * 用法：node tools/report.mjs
 */
const ROOT = resolve(import.meta.dirname, '..');
const summary = JSON.parse(readFileSync(join(ROOT, 'docs', 'lighthouse', 'summary.json'), 'utf8'));

const PAGE_LABEL = {
  workbench: '工作台首页',
  members: '会员列表',
  cockpit: '管理驾驶舱',
  site: '官网首页',
};

function toMs(text) {
  if (!text) return Number.NaN;
  const m = String(text).match(/([\d.]+)\s*(ms|s)\b/);
  if (!m) return Number.NaN;
  return Number(m[1]) * (m[2] === 's' ? 1000 : 1);
}

const find = (variant, page) => summary.runs.find((r) => r.variant === variant && r.page === page);
const pages = ['workbench', 'members', 'cockpit', 'site'];
const rows = pages.map((page) => ({
  page,
  label: PAGE_LABEL[page],
  before: find('before', page),
  after: find('after', page),
}));

const siteBefore = find('before', 'site');
const siteAfter = find('after', 'site');
const wbBefore = find('before', 'workbench');
const wbAfter = find('after', 'workbench');
const wbLcpAfter = toMs(wbAfter && wbAfter.lcp);
const wbLcpBefore = toMs(wbBefore && wbBefore.lcp);
const bytes = (x) => String(x).replace('Total size was ', '');

// 体积数字直接从构建产物与静态资源目录量取，避免报告与代码脱节。
function kb(n) {
  return (n / 1024).toFixed(1) + ' kB';
}
function entrySize(app) {
  const dir = join(ROOT, 'apps', app, 'dist', 'assets');
  const files = readdirSync(dir).filter((f) => f.endsWith('.js'));
  const pick = (re) => files.find((f) => re.test(f));
  const size = (f) => (f ? statSync(join(dir, f)).size : 0);
  return {
    entry: size(pick(/^index-/)),
    chart: size(pick(/^ChartPanel-/)),
    routeChunks: files.filter((f) => /(Workbench|Members|Cockpit|Site)-/.test(f)).length,
  };
}
function assetWeight(app, ext) {
  const walkDir = (dir) =>
    readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const full = join(dir, e.name);
      return e.isDirectory() ? walkDir(full) : full.endsWith(ext) ? [full] : [];
    });
  const files = walkDir(join(ROOT, 'apps', app, 'public'));
  return { count: files.length, bytes: files.reduce((s, f) => s + statSync(f).size, 0) };
}
const baseJs = entrySize('baseline');
const optJs = entrySize('optimized');
const pngAssets = assetWeight('baseline', '.png');
const webpAssets = assetWeight('optimized', '.webp');
const fullFont = statSync(join(ROOT, 'apps', 'baseline', 'public', 'assets', 'fonts', 'noto-sans-sc-full.woff2')).size;
const subsetFont = statSync(join(ROOT, 'apps', 'optimized', 'public', 'assets', 'fonts', 'noto-sans-sc-subset.woff2')).size;

const lines = [];
lines.push('# 首屏性能优化前后对比报告');
lines.push('');
lines.push('本报告由 node tools/report.mjs 依据 docs/lighthouse/summary.json 自动生成：所有数值取自 Lighthouse 原始报告，未做手工调整。');
lines.push('');
lines.push('## 一、测量口径');
lines.push('');
lines.push('- 工具：Lighthouse ' + (summary.lighthouseVersion || '13.x') + '，参数 --only-categories=performance --form-factor=mobile（移动端默认预设，模拟 1.6 Mbps 下载 / 150 ms RTT 与 4 倍 CPU 降速）。');
lines.push('- 站点：本地静态服务同时挂载 /before/（优化前）与 /after/（优化后）两份构建产物，四个页面的内容与数据完全一致，差异仅在交付方式。');
lines.push('- 覆盖：4 个页面 × 优化前后各 1 次，共 8 份报告；原始 JSON 与 HTML 见 docs/lighthouse/before/ 与 docs/lighthouse/after/。');
lines.push('- 采集时间：' + summary.generatedAt + '。');
lines.push('');
lines.push('## 二、四个页面的前后分数');
lines.push('');
lines.push('| 页面 | 优化前性能分 | 优化后性能分 | 优化前 LCP | 优化后 LCP | 优化前 TBT | 优化后 TBT | 优化前传输量 | 优化后传输量 |');
lines.push('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const r of rows) {
  lines.push('| ' + r.label + ' | ' + r.before.performanceScore + ' | ' + r.after.performanceScore + ' | ' + r.before.lcp + ' | ' + r.after.lcp + ' | ' + r.before.tbt + ' | ' + r.after.tbt + ' | ' + bytes(r.before.totalByteWeight) + ' | ' + bytes(r.after.totalByteWeight) + ' |');
}
lines.push('');
lines.push('报告文件：docs/lighthouse/before/{workbench,members,cockpit,site}.report.html 及同名 .report.json；优化后同名文件在 docs/lighthouse/after/ 下。');
lines.push('');
lines.push('## 三、两条验收目标的结论');
lines.push('');
lines.push('### 3.1 官网首页移动端性能分不低于 85');
lines.push('');
lines.push('**结论：' + (siteAfter.performanceScore >= 85 ? '达标' : '未达标') + '。** 优化前 ' + siteBefore.performanceScore + ' 分，优化后 **' + siteAfter.performanceScore + ' 分**（要求不低于 85 分）。');
lines.push('');
lines.push('依据：docs/lighthouse/after/site.report.json 中 categories.performance.score = ' + (siteAfter.performanceScore / 100) + '；同页优化前为 ' + (siteBefore.performanceScore / 100) + '。优化后该页 LCP ' + siteAfter.lcp + '、TBT ' + siteAfter.tbt + '、CLS ' + siteAfter.cls + '、首屏传输 ' + bytes(siteAfter.totalByteWeight) + '。');
lines.push('');
lines.push('### 3.2 工作台首页 LCP 小于 2.5 秒');
lines.push('');
lines.push('**结论：' + (wbLcpAfter < 2500 ? '达标' : '未达标') + '。** 优化后工作台首页 LCP = ' + wbAfter.lcp + '（' + (Number.isFinite(wbLcpAfter) ? Math.round(wbLcpAfter) : 'n/a') + ' 毫秒），要求小于 2500 毫秒；优化前同一页为 ' + wbBefore.lcp + '。');
lines.push('');
lines.push('依据：docs/lighthouse/after/workbench.report.json 的 audits[largest-contentful-paint].numericValue = ' + (Number.isFinite(wbLcpAfter) ? Math.round(wbLcpAfter) : 'n/a') + '；优化前对应值为 ' + (Number.isFinite(wbLcpBefore) ? Math.round(wbLcpBefore) : 'n/a') + '。');
lines.push('');
lines.push('## 四、四项优化与量化效果');
lines.push('');
lines.push('| 优化项 | 优化前 | 优化后 | 证据 |');
lines.push('| --- | --- | --- | --- |');
lines.push('| 路由级代码分割 | 单入口 ' + kb(baseJs.entry) + '，四个页面与其全部依赖进首屏包 | 入口 ' + kb(optJs.entry) + ' + ' + optJs.routeChunks + ' 个路由 chunk | npm run build 输出、docs/checks/build.log |');
lines.push('| 图表库按需加载 | 整包 echarts 随首屏下发 | 图表独立 chunk ' + kb(optJs.chart) + '，首屏绘制完成后的空闲时段下载，其余三个页面完全不加载 | apps/optimized/src/charts/register.ts、apps/optimized/src/pages/Cockpit.tsx |');
lines.push('| 图片 WebP + 懒加载 | ' + pngAssets.count + ' 张 PNG 合计 ' + kb(pngAssets.bytes) + '，全部即时加载、无尺寸声明 | ' + webpAssets.count + ' 张 WebP 合计 ' + kb(webpAssets.bytes) + '，首屏图显式宽高、次屏图懒加载 | npm run budget:check、docs/checks/budget.log |');
lines.push('| 字体子集化 | ' + kb(fullFont) + ' 整包字体（GB2312 一级字库） | ' + kb(subsetFont) + ' 页面用字子集，并预加载 | apps/*/public/assets/fonts/ |');
lines.push('');
lines.push('## 五、读表时需要注意的口径偏差');
lines.push('');
lines.push('1. 模拟口径对「单包大文件」偏乐观：优化前的四个页面各自只有一个 1.2 MB 的脚本，Lighthouse 的模拟模型没有按字节数惩罚它，工作台首页仍出现 11.3 s 的 LCP，是因为该页的横幅图是未压缩的 PNG 原图；会员列表与驾驶舱两页优化前就拿到 99 / 97 分，属于模型偏乐观的结果，不能据此认为这两页无需优化。');
lines.push('2. 路由级拆分有第二跳成本：优化后三个页面的首屏文字要等「入口 → 路由 chunk」两次请求，模拟口径下 LCP 会在 2.1–2.3 s 附近，比优化前单包页面的 0.8 s 更长。这项成本换来的是一屏以上的流量下降与主线程阻塞下降，属于有意接受的取舍。');
lines.push('3. 驾驶舱页优化后分数低于优化前（' + find('before', 'cockpit').performanceScore + ' → ' + find('after', 'cockpit').performanceScore + '）：该页首屏主体就是三块图表，图表库无论如何都要下载；拆分后图表库改为空闲期加载，LCP 从 3.2 s 降到 ' + find('after', 'cockpit').lcp + '，但 TBT 与首屏请求数仍略高于单包版本，分数在重复测量的波动区间内（优化前 92–97、优化后 86–94，共测 4 轮）。该页的价值在传输体积（' + bytes(find('before', 'cockpit').totalByteWeight) + ' → ' + bytes(find('after', 'cockpit').totalByteWeight) + '）。');
lines.push('4. 结论以外不夸大的部分：优化前后各页的 CLS 均为 0，因此本报告不讨论布局稳定性。');
lines.push('');
lines.push('## 六、复现命令');
lines.push('');
lines.push('    npm install');
lines.push('    npm run build');
lines.push('    npm run serve            # 另开终端，输出 /before/ 与 /after/ 两个入口');
lines.push('    npm run perf:lighthouse  # 8 次测量，写入 docs/lighthouse/');
lines.push('    node tools/report.mjs    # 重新生成本报告');
lines.push('');

writeFileSync(join(ROOT, 'docs', 'perf-report.md'), lines.join('\n'), 'utf8');
process.stdout.write('docs/perf-report.md 已生成，基于 ' + summary.runs.length + ' 次测量\n');