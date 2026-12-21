import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const project = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
const preview = process.argv.includes('--preview');
const root = preview ? path.join(project, 'dist') : project;
const port = preview ? 4175 : 5175;
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    const relative = pathname === '/' ? 'index.html' : pathname.slice(1);
    const file = path.resolve(root, relative);
    if (!file.startsWith(root + path.sep) || (relative !== 'index.html' && !relative.startsWith('src/')) || !types[path.extname(file)]) {
      res.writeHead(404).end('Not found'); return;
    }
    const content = await readFile(file);
    res.writeHead(200, { 'Content-Type': `${types[path.extname(file)]}; charset=utf-8`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(content);
  } catch { res.writeHead(404).end('Not found'); }
});
server.on('error', error => { console.error(`Serveren kunne ikke starte: ${error.message}`); process.exitCode = 1; });
server.listen(port, '127.0.0.1', () => console.log(`Jo færre jo bedre: http://127.0.0.1:${port}\nStop med Ctrl+C. Genindlæs browseren efter kodeændringer.`));
