import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webp': 'image/webp'
};

// Only expose known static assets inside public/.
const assets = new Map();
for (const entry of await readdir(root, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !mime[extname(entry.name)]) continue;
  const file = join(entry.parentPath, entry.name);
  assets.set('/' + file.slice(root.length).split(sep).join('/'), file);
}
assets.set('/', assets.get('/index.html'));

export const server = createServer(async (req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    res.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  const file = assets.get(req.url.split('?')[0]);
  if (!file) return res.writeHead(404).end('Not found');
  try {
    const content = await readFile(file);
    res.writeHead(200, {
      'Content-Type': mime[extname(file)],
      'Content-Length': content.length,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-cache'
    });
    res.end(req.method === 'HEAD' ? undefined : content);
  } catch {
    res.writeHead(500).end('Unable to load asset');
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  server.listen(port, process.env.HOST || '127.0.0.1', () => {
    console.log('Skylane listening on port ' + server.address().port);
  });
}
