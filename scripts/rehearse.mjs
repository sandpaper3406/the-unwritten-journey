// This server serves only compiled recipient files plus one loopback-only,
// random capability URL. Never serve the repository root over HTTP.
import http from 'node:http';
import { randomBytes } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, resolve, sep } from 'node:path';
import { build, root } from './build.mjs';
import { storageKey } from '../web/locks.js';

const states = await build({ rehearsal: true });
const ticket = randomBytes(24).toString('hex');
const portal = '/host/' + ticket;
const dist = resolve(root, 'dist');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json', '.jpg':'image/jpeg', '.webp':'image/webp', '.mp3':'audio/mpeg', '.m4a':'audio/mp4', '.svg':'image/svg+xml', '.txt':'text/plain' };
const server = http.createServer(async (req, res) => {
  try {
    if (req.headers.host !== '127.0.0.1:' + server.address().port || req.method !== 'GET') {
      res.writeHead(403).end(); return;
    }
    const path = new URL(req.url, 'http://127.0.0.1').pathname;
    if (path === portal) {
      res.writeHead(200, { 'Content-Type':'text/html; charset=utf-8', 'Cache-Control':'no-store', 'Referrer-Policy':'no-referrer' });
      res.end(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private rehearsal</title><link rel="stylesheet" href="/journal.css"><main><h1>Private rehearsal</h1><p>Choose a starting page. Return here to try another scene.</p><label>Preview <select id="scene"></select></label> <button id="preview">Open preview</button><p><button id="reset">Clear rehearsal progress</button></p><p id="status" role="status"></p></main><script type="module">
const states = ${JSON.stringify(states).replaceAll('<', '\\u003c')};
const key = ${JSON.stringify(storageKey)};
for (const name of Object.keys(states)) scene.add(new Option(name, name));
preview.onclick = () => { localStorage.setItem(key, JSON.stringify(states[scene.value])); location.href='/'; };
reset.onclick = () => { localStorage.removeItem(key); document.querySelector('#status').textContent = 'Rehearsal progress cleared.'; };
</script></html>`); return;
    }
    const file = resolve(dist, '.' + (path === '/' ? '/index.html' : decodeURIComponent(path)));
    if (!file.startsWith(dist + sep) || !(await stat(file)).isFile()) throw new Error();
    const content = await readFile(file);
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Content-Length': content.length, 'Cache-Control':'no-store' });
    res.end(content);
  } catch { res.writeHead(404).end(); }
});
server.listen(Number(process.env.PORT || 4177), '127.0.0.1', () => {
  console.log('Private rehearsal — http://127.0.0.1:' + server.address().port + portal);
});
