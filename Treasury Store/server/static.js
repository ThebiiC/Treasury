import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { matchRoute } from '../public/js/shared/routes.js';

const ROOT = fileURLToPath(new URL('../public', import.meta.url));
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
};

async function find(pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return null;
  }
  const file = join(ROOT, decoded);
  if (decoded.includes('\0') || !file.startsWith(ROOT + sep) || !TYPES[extname(file)]) return null;
  const info = await stat(file).catch(() => null);
  return info?.isFile() ? { file, info } : null;
}

/** Sends a file from public/, or the store page for any other address. */
export async function serveStatic(request, response, pathname) {
  let status = 200;
  let found = await find(pathname);
  if (!found) {
    if (extname(pathname)) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not found');
      return;
    }
    if (!matchRoute(pathname)) status = 404;
    found = await find('/index.html');
  }

  const type = extname(found.file);
  const modified = found.info.mtime.toUTCString();
  const headers = {
    'Content-Type': TYPES[type],
    'Last-Modified': modified,
    'Cache-Control': type === '.jpg' || type === '.svg' ? 'public, max-age=86400' : 'no-cache',
  };
  if (status === 200 && request.headers['if-modified-since'] === modified) {
    response.writeHead(304, headers).end();
    return;
  }
  response.writeHead(status, { ...headers, 'Content-Length': found.info.size });
  if (request.method === 'HEAD') response.end();
  else createReadStream(found.file).on('error', () => response.destroy()).pipe(response);
}
