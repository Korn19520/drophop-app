// Đóng gói mã nguồn vào dist/: main, preload, giao diện, font (đóng gói sẵn, không tải mạng) và icon.
import * as esbuild from 'esbuild';
import * as fs from 'node:fs';
import * as path from 'node:path';

const out = 'dist';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });

const chung = { bundle: true, sourcemap: false, logLevel: 'warning', target: 'node22' };
await esbuild.build({ ...chung, entryPoints: ['src/main/main.ts'], outfile: `${out}/main.js`, platform: 'node', format: 'cjs', external: ['electron'] });
await esbuild.build({ ...chung, entryPoints: ['src/main/preload.ts'], outfile: `${out}/preload.js`, platform: 'node', format: 'cjs', external: ['electron'] });
await esbuild.build({ ...chung, entryPoints: ['src/renderer/app.ts'], outfile: `${out}/app.js`, platform: 'browser', format: 'iife', target: 'chrome130' });

for (const f of ['index.html', 'style.css']) fs.copyFileSync(path.join('src/renderer', f), path.join(out, f));
// fs.cpSync làm Node 24 thoát ngang (mã 127) với đường dẫn có chữ có dấu, nên chép từng file.
fs.mkdirSync(path.join(out, 'assets'), { recursive: true });
for (const f of fs.readdirSync('src/assets')) fs.copyFileSync(path.join('src/assets', f), path.join(out, 'assets', f));

// Font: lấy khối @font-face của các bộ chữ latin, latin-ext, vietnamese từ @fontsource.
const subsets = ['latin', 'latin-ext', 'vietnamese'];
let css = '';
for (const [pkg, weights] of [['nunito', [500, 600, 700, 800, 900]], ['jetbrains-mono', [400, 500, 700]]]) {
  const dir = path.join('node_modules/@fontsource', pkg);
  for (const w of weights) {
    const src = fs.readFileSync(path.join(dir, `${w}.css`), 'utf8');
    for (const block of src.split('/*').slice(1)) {
      const name = block.slice(0, block.indexOf('*/')).trim();
      const sub = name.replace(new RegExp(`^${pkg}-`), '').replace(/-\d+-normal$/, '');
      if (!subsets.includes(sub)) continue;
      let body = '/*' + block;
      body = body.replace(/url\(\.\/files\/([^)]+\.woff2)\)/g, (_, f) => {
        fs.copyFileSync(path.join(dir, 'files', f), path.join(out, 'fonts', f));
        return `url(./fonts/${f})`;
      }).replace(/,\s*url\(\.\/files\/[^)]+\.woff\)\s*format\('woff'\)/g, '');
      css += body + '\n';
    }
  }
}
fs.writeFileSync(path.join(out, 'fonts.css'), css);
console.log('Đã build vào dist/');
