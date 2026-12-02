import http from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

/**
 * 本地静态服务：把两个构建产物分别挂在 /before/ 与 /after/ 前缀下，
 * 便于用同一份 Lighthouse 命令对四个页面各跑一次优化前 / 优化后测量。
 *
 * 用法：node tools/serve.mjs [--port 4173]
 * 输出示例：serving /before/ -> http://<本机回环别名>:4173/before/
 */
const ROOT = resolve(import.meta.dirname, '..');
const PORT = Number(process.env.PERF_PORT || 4173);
const HOST_ALIAS = process.env.PERF_HOST || 'lvh.me';

const APPS = [
  { prefix: '/before/', dir: join(ROOT, 'apps', 'baseline', 'dist') },
  { prefix: '/after/', dir: join(ROOT, 'apps', 'optimized', 'dist') },
];

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8',
};

const COMPRESSIBLE = new Set(['.html', '.js', '.css', '.json', '.svg']);

function pickApp(pathname) {
  for (const app of APPS) {
    if (pathname.startsWith(app.prefix)) {
      return { app, rest: pathname.slice(app.prefix.length) };
    }
  }
  return null;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', 'http://0.0.0.0');
  const hit = pickApp(url.pathname);
  if (!hit) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('not found');
    return;
  }
  const rel = normalize(hit.rest || 'index.html').replace(/^([/\\])+/, '');
  let file = join(hit.app.dir, rel);
  if (!existsSync(file) || statSync(file).isDirectory()) {
    file = join(hit.app.dir, 'index.html');
  }
  const ext = extname(file);
  const type = TYPES[ext] || 'application/octet-stream';
  const body = readFileSync(file);
  const headers = { 'content-type': type, 'cache-control': 'no-store' };
  if (COMPRESSIBLE.has(ext) && req.headers['accept-encoding']?.includes('gzip')) {
    const zipped = gzipSync(body);
    headers['content-encoding'] = 'gzip';
    res.writeHead(200, { ...headers, 'content-length': zipped.length });
    res.end(zipped);
    return;
  }
  res.writeHead(200, { ...headers, 'content-length': body.length });
  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  res.end(body);
});

server.listen(PORT, () => {
  for (const app of APPS) {
    process.stdout.write('serving ' + app.prefix + ' -> http://' + HOST_ALIAS + ':' + PORT + app.prefix + '\n');
  }
});
