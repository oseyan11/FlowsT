const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const DIST = path.join(ROOT, 'dist');

const STATIC_FILES = [
  'index.html',
  'app.js',
  'style.css',
  'sw.js',
  'manifest.json',
  '_headers'
];

const STATIC_DIRS = ['icons'];

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

for (const file of STATIC_FILES) {
  const src = path.join(ROOT, file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(DIST, file));
  }
}

for (const dir of STATIC_DIRS) {
  const srcDir = path.join(ROOT, dir);
  if (fs.existsSync(srcDir)) {
    fs.cpSync(srcDir, path.join(DIST, dir), { recursive: true });
  }
}

console.log('Built static assets into ./dist for Cloudflare Workers');
