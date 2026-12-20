import { build } from 'esbuild';
import fs from 'node:fs';
const pack = await build({
  entryPoints: ['src/game.js'],
  bundle: true,
  charset: 'utf8',
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
});
const assets = Object.fromEntries(
  fs
    .readdirSync('assets')
    .map((f) => [
      f.split('.')[0],
      'data:' +
        (f.endsWith('ttf') ? 'font/ttf' : 'image/png') +
        ';base64,' +
        fs.readFileSync('assets/' + f).toString('base64'),
    ]),
);
let page = fs
  .readFileSync('src/index.html', 'utf8')
  .replace('/*STYLE*/', () => fs.readFileSync('src/ui.css', 'utf8'))
  .replace('/*BUNDLE*/', () =>
    ('const FILES=' + JSON.stringify(assets) + ';\n' + pack.outputFiles[0].text).replaceAll(
      '</script',
      '<\\/script',
    ),
  );
fs.mkdirSync('out', { recursive: true });
// Carry third-party notices in the offline build, including the embedded font licences.
const notices = fs
  .readdirSync('licenses')
  .map((f) => f + '\n' + fs.readFileSync('licenses/' + f, 'utf8'))
  .join('\n\n');
page = page.replace(
  '</body>',
  () => '<script id="licences" type="text/plain">' + notices + '</script></body>',
);
fs.writeFileSync('out/index.html', page);
