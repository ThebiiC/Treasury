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
  '.mp4': 'video/mp4',
};
const CACHED = new Set(['.jpg', '.svg', '.mp4']);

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

/** Reads a Range header such as "bytes=0-1". Safari only plays video that is sent this way. */
function readRange(header, size) {
  const [, first, last] = header?.match(/^bytes=(\d*)-(\d*)$/) ?? [];
  if (!first && !last) return null;
  const start = first ? Number(first) : Math.max(size - Number(last), 0);
  const end = first && last ? Math.min(Number(last), size - 1) : size - 1;
  return { start, end, valid: start <= end };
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
    'Cache-Control': CACHED.has(type) ? 'public, max-age=86400' : 'no-cache',
  };
  if (status === 200 && request.headers['if-modified-since'] === modified) {
    response.writeHead(304, headers).end();
    return;
  }

  const { size } = found.info;
  const range = type === '.mp4' ? readRange(request.headers.range, size) : null;
  if (type === '.mp4') headers['Accept-Ranges'] = 'bytes';
  if (range && !range.valid) {
    response.writeHead(416, { 'Content-Range': `bytes */${size}` }).end();
    return;
  }
  if (range) {
    status = 206;
    headers['Content-Range'] = `bytes ${range.start}-${range.end}/${size}`;
  }
  const { start, end } = range ?? { start: 0, end: size - 1 };
  response.writeHead(status, { ...headers, 'Content-Length': end - start + 1 });
  if (request.method === 'HEAD') response.end();
  else createReadStream(found.file, { start, end }).on('error', () => response.destroy()).pipe(response);
}
