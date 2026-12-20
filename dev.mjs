import { createServer } from 'node:http';
import { readFileSync, watch } from 'node:fs';
import { execFileSync } from 'node:child_process';

const port = Number(process.env.PORT) || 5173;
const compile = () => execFileSync(process.execPath, ['build.mjs'], { stdio: 'inherit' });
compile();
let timer;
for (const dir of ['src', 'assets'])
  watch(dir, () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      try {
        compile();
        console.log('Rebuilt. Refresh the game to see changes.');
      } catch {}
    }, 150);
  });
createServer((req, res) => {
  if (req.url !== '/' && req.url !== '/India_Unbound.html') return res.writeHead(404).end();
  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(readFileSync('out/India_Unbound.html'));
}).listen(port, '127.0.0.1', () => console.log('Open http://127.0.0.1:' + port));
