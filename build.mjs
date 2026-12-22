import { build } from 'esbuild'; import fs from 'node:fs'; import { execSync } from 'node:child_process';
const r = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', target: 'es2021', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), html = fs.readFileSync('src/index.html', 'utf8');
if (!fs.existsSync('src/font.b64') || process.argv.includes('--font')) {
  const txt = html + ['main', 'stage', 'sim'].map(f => fs.readFileSync(`src/${f}.js`, 'utf8')).join('') + '0123456789:%!?,.()~ ' + 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'; fs.writeFileSync('/tmp/g.txt', txt);
  execSync('python3 src/mkfont.py /tmp/g.txt src/font.b64');
}
fs.mkdirSync('public', { recursive: true }); fs.writeFileSync('public/index.html', html.replace('__FONT__', () => fs.readFileSync('src/font.b64', 'utf8').trim()).replace('__JS__', () => js));
console.log('index.html', (fs.statSync('public/index.html').size / 1024 | 0) + 'KB');
