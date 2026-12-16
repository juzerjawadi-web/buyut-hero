import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { gzip } from 'node:zlib';
import { promisify } from 'node:util';

const gzipAsync = promisify(gzip);
const root = fileURLToPath(new URL('./dist/', import.meta.url));
const port = Number(process.env.PORT) || 3000;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.css': 'text/css; charset=utf-8'
};

const compressible = new Set(['.html', '.js', '.css']);

http.createServer(async (req, res) => {
  try {
    if (!['GET', 'HEAD'].includes(req.method)) {
      res.writeHead(405);
      return res.end();
    }

    const reqUrl = new URL(req.url, 'http://localhost');
    const pathname = decodeURIComponent(reqUrl.pathname);
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));

    if (!file.startsWith(root)) {
      res.writeHead(403);
      return res.end('Forbidden');
    }

    if (!(await stat(file)).isFile()) throw Error('Not found');

    const ext = path.extname(file);
    let bytes = await readFile(file);
    const headers = {
      'Content-Type': types[ext] || 'application/octet-stream',
      'Cache-Control': ext === '.webp' || ext === '.jpg'
        ? 'public, max-age=31536000, immutable'
        : 'no-cache'
    };

    const acceptEncoding = req.headers['accept-encoding'] || '';
    if (compressible.has(ext) && acceptEncoding.includes('gzip')) {
      bytes = await gzipAsync(bytes);
      headers['Content-Encoding'] = 'gzip';
      headers['Vary'] = 'Accept-Encoding';
    }

    headers['Content-Length'] = bytes.length;
    res.writeHead(200, headers);
    res.end(req.method === 'HEAD' ? undefined : bytes);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`Buyut.com: http://localhost:${port}`));
