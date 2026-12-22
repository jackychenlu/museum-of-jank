/** Folds the built site into one HTML file that works anywhere, even from a download. */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const assets = readdirSync('dist/assets');
const read = (end: string) => readFileSync(`dist/assets/${assets.find((f) => f.endsWith(end))}`, 'utf8');
let html = readFileSync('dist/index.html', 'utf8');
html = html
  .replace(/<script type="module"[^>]*src="\.\/assets[^>]*><\/script>\s*/, '')
  .replace(/<link rel="stylesheet"[^>]*href="\.\/assets[^>]*>/, () => `<style>\n${read('.css')}</style>`)
  .replace('</body>', () => `<script type="module">\n${read('.js').replaceAll('</script', '<\\/script')}</script>\n</body>`);
if (/\.\/assets/.test(html)) throw new Error('something still points at ./assets');
writeFileSync('dist/museum-of-jank.html', html);
console.log(`dist/museum-of-jank.html ${Math.round(html.length / 1024)} KB`);
