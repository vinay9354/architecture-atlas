/**
 * Serves build/ the way GitHub Pages does. `docusaurus serve` 3.10 redirects .woff2 files to a
 * page address, so fonts fail to load there.
 */
import {createReadStream, existsSync, statSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname, join, normalize} from 'node:path';

const root = new URL('../build', import.meta.url).pathname;
const base = '/architecture-atlas/';
const port = Number(process.env.PORT ?? 3100);
const types: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.woff2': 'font/woff2',
};

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  if (!path.startsWith(base)) {
    response.writeHead(302, {location: base}).end();
    return;
  }
  let file = join(root, normalize(path.slice(base.length - 1)));
  if (existsSync(file) && statSync(file).isDirectory()) {
    if (!path.endsWith('/')) {
      response.writeHead(301, {location: `${path}/`}).end();
      return;
    }
    file = join(file, 'index.html');
  }
  const found = file.startsWith(root) && existsSync(file);
  if (!found) file = join(root, '404.html');
  response.writeHead(found ? 200 : 404, {'content-type': types[extname(file)] ?? 'application/octet-stream'});
  createReadStream(file).pipe(response);
}).listen(port, '127.0.0.1', () => console.log(`http://localhost:${port}${base}`));
