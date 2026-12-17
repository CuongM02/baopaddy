// Gộp cả game thành dist/baopaddy.html: một file duy nhất, mở thẳng hoặc đăng làm artifact đều chạy.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2021', charset: 'utf8', write: false, legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
let h = readFileSync('index.html', 'utf8');
h = h.replace(/<link[^>]*src\/style\.css"[^>]*>/, () => `<style>${readFileSync('src/style.css', 'utf8')}</style>`).replace(/<script[^>]*src\/main\.js"[^>]*><\/script>/, () => `<script>${js}</script>`);
mkdirSync('dist', { recursive: true }); writeFileSync('dist/baopaddy.html', h); console.log('dist/baopaddy.html', (h.length / 1024) | 0, 'KB');
