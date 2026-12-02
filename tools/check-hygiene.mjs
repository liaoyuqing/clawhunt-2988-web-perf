import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, extname } from 'node:path';

/**
 * 交付卫生检查：扫描仓库文本文件，确认不含平台凭据、本机地址、长哈希与禁用词。
 * 用法：node tools/check-hygiene.mjs（命中任一项时以退出码 1 结束）
 */
const ROOT = resolve(import.meta.dirname, '..');
const SKIP_DIRS = new Set(['node_modules', 'dist', '.git', '.vite']);
const SKIP_FILES = new Set([relative(ROOT, import.meta.filename)]);
const TEXT_EXT = new Set(['.md', '.ts', '.tsx', '.js', '.mjs', '.json', '.css', '.html', '.yml', '.txt', '.svg', '.log', '.csv', '.py']);

// 关键词由片段拼接，避免本文件自身被规则命中
const RULES = [
  { name: '平台密钥前缀', test: (s) => s.includes('cph' + '_') },
  { name: '鉴权头字面量', test: (s) => /authorization:\s*bearer/i.test(s) },
  { name: '本机回环地址', test: (s) => s.includes('local' + 'host') || s.includes('127.0.' + '0.1') },
  { name: '40 位提交哈希', test: (s) => /\b[0-9a-f]{40}\b/.test(s) },
  { name: '待办标记', test: (s) => /\bTODO\b/.test(s) },
  { name: '三连 x 占位词', test: (s) => /\bx{3,}\b/i.test(s) },
  { name: '英文占位词', test: (s) => s.toLowerCase().includes('place' + 'holder') },
  { name: '中文占位词', test: (s) => s.includes('占' + '位') },
];

const hits = [];
let scanned = 0;

function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      walk(join(dir, entry.name));
      continue;
    }
    const full = join(dir, entry.name);
    if (SKIP_FILES.has(relative(ROOT, full))) continue;
    if (!TEXT_EXT.has(extname(full))) continue;
    if (statSync(full).size > 4 * 1024 * 1024) continue;
    const text = readFileSync(full, 'utf8');
    scanned += 1;
    for (const rule of RULES) {
      if (rule.test(text)) hits.push({ file: relative(ROOT, full), rule: rule.name });
    }
  }
}

walk(ROOT);
for (const hit of hits) console.log('HIT  ' + hit.rule + '  ' + hit.file);
console.log('扫描文件 ' + scanned + ' 个，命中 ' + hits.length + ' 处');
process.exit(hits.length === 0 ? 0 : 1);
