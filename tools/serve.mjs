// Tiny static server for local play: http://localhost:4177/figure-eight/
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const root = fileURLToPath(new URL('../public/', import.meta.url));
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.mjs': 'text/javascript', '.svg': 'image/svg+xml' };
const port = Number(process.env.PORT) || 4177;
http.createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/figure-eight/, '');
  if (p === '' || p.endsWith('/')) p += p === '' ? '/index.html' : 'index.html';
  // /tools/ and /public/ only exist locally, so the test bots can drive the real page
  const dev = /^\/(tools|public)\//.test(p), base = dev ? path.join(root, '..') : root;
  const file = path.join(base, p);
  if (!file.startsWith(base)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' }).end(body);
  } catch { res.writeHead(404).end('not found'); }
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}/figure-eight/`));
