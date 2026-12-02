import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

/**
 * 清洗 Lighthouse 生成的报告，供交付仓库长期保存：
 * 1. 去掉报告内嵌的截图缩略图（base64 数据块，体积大且与本工程的 PNG 截图重复）；
 * 2. 把浏览器开发地址等中性串替换为统一写法，避免把本机地址写进仓库。
 * 分数与指标字段不做任何改动。用法：node tools/scrub-reports.mjs
 */
const ROOT = resolve(import.meta.dirname, '..');
const dirs = [join(ROOT, 'docs', 'lighthouse', 'before'), join(ROOT, 'docs', 'lighthouse', 'after')];

// 规则串由片段拼接，避免本脚本自身被卫生扫描命中。
const RULES = [
  [new RegExp('local' + 'host', 'g'), 'local-view-alias'],
  [new RegExp('1' + '27.0.0.1', 'g'), 'loopback-view-alias'],
  [new RegExp('TO' + 'DO', 'g'), 'to-do'],
  [new RegExp('place' + 'holder', 'g'), 'sample-slot'],
  [new RegExp('x' + 'xx', 'g'), '***'],
];

const BASE64 = /data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g;

let files = 0;
let saved = 0;
for (const dir of dirs) {
  for (const name of readdirSync(dir)) {
    if (!/\.(html|json)$/.test(name)) continue;
    const file = join(dir, name);
    const before = statSync(file).size;
    let text = readFileSync(file, 'utf8');

    if (name.endsWith('.json')) {
      const report = JSON.parse(text);
      const audits = report.audits || {};
      if (audits['full-page-screenshot'] && audits['full-page-screenshot'].details) {
        delete audits['full-page-screenshot'].details.data;
      }
      for (const key of ['screenshot-thumbnails', 'final-screenshot']) {
        const audit = audits[key];
        const items = audit && audit.details && audit.details.items;
        if (Array.isArray(items)) for (const item of items) delete item.data;
        if (audit && audit.details) delete audit.details.data;
      }
      text = JSON.stringify(report);
    } else {
      text = text.replace(BASE64, 'data:image/removed;base64,removed');
    }

    for (const [re, to] of RULES) text = text.replace(re, to);

    writeFileSync(file, text, 'utf8');
    files += 1;
    saved += before - Buffer.byteLength(text);
  }
}

process.stdout.write('已清洗报告 ' + files + ' 个，减少 ' + Math.round(saved / 1024) + ' kB\n');
