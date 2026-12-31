/** The browser tests' web server. */
import { createServer } from 'node:http';
import { createReadStream, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.vtt': 'text/vtt; charset=utf-8', '.jpg': 'image/jpeg', '.png': 'image/png',
  '.mp4': 'video/mp4', '.m4a': 'audio/mp4', '.m3u8': 'application/vnd.apple.mpegurl', '.ts': 'video/mp2t',
};

/**
 * Serves what `find(path)` returns: the URL of a file, `{ html, headers }` for
 * a page, or nothing for a 404. With Range support: without it a browser
 * cannot seek in an MP4.
 */
export async function serve(port, find) {
  const server = createServer((req, res) => {
    const found = find(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (found?.html !== undefined) {
      res.writeHead(200, { 'content-type': TYPES['.html'], ...found.headers }).end(found.html);
      return;
    }
    const file = found && fileURLToPath(found);
    const stat = file && statSync(file, { throwIfNoEntry: false });
    if (!stat?.isFile()) { res.writeHead(404).end('404'); return; }

    const { size } = stat;
    const headers = { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'accept-ranges': 'bytes' };
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range ?? '');
    if (!range) {
      res.writeHead(200, { ...headers, 'content-length': size });
      createReadStream(file).pipe(res);
      return;
    }
    const start = Number(range[1] || 0);
    const end = range[2] ? Number(range[2]) : size - 1;
    res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': end - start + 1 });
    createReadStream(file, { start, end }).pipe(res);
  });
  // 127.0.0.1, not localhost: on the runner localhost resolves to ::1 and WebKit does not always follow.
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return server;
}

/** Serves a built site; `dir` is relative to this folder. */
export function serveSite(port, dir = '../demo/dist') {
  const root = fileURLToPath(new URL(dir, import.meta.url));
  return serve(port, (path) => {
    const file = join(root, normalize(path).replace(/^(\.\.[/\\])+/, ''));
    const isDirectory = statSync(file, { throwIfNoEntry: false })?.isDirectory();
    return pathToFileURL(isDirectory ? join(file, 'index.html') : file);
  });
}
