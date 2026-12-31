// Instalar la app: qué aparato es y que el archivo de instalación esté completo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';

await build({ entryPoints: ['src/utils/install.ts'], bundle: true, format: 'esm', platform: 'node', external: ['react'], outfile: 'node_modules/.tmp/install.mjs', banner: { js: '' }, plugins: [{ name: 'react', setup: (b) => { b.onResolve({ filter: /^react$/ }, () => ({ path: 'react', namespace: 'falso' })); b.onLoad({ filter: /.*/, namespace: 'falso' }, () => ({ contents: 'export const useState=0,useEffect=0' })); } }] });
const { deviceOf, isInsideApp } = await import('../node_modules/.tmp/install.mjs');

test('reconoce el aparato y los navegadores que no pueden instalar', () => {
  const chrome = 'Mozilla/5.0 (Linux; Android 14; Pixel) AppleWebKit/537.36 Chrome/130.0 Mobile Safari/537.36';
  const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15';
  assert.equal(deviceOf(chrome, 5), 'android');
  assert.equal(deviceOf('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)', 5), 'iphone');
  assert.equal(deviceOf(mac, 5), 'iphone'); // iPad
  assert.equal(deviceOf(mac, 0), 'computadora');
  assert.equal(isInsideApp(chrome), false);
  assert.equal(isInsideApp(mac), false);
  assert.equal(isInsideApp(`${chrome} Instagram 300.0`), true);
  assert.equal(isInsideApp('Mozilla/5.0 (iPhone) [FBAN/FBIOS;FBAV/400]'), true);
});

test('el archivo de instalación abre el panel y sus imágenes existen', () => {
  const m = JSON.parse(readFileSync('public/manifest.json', 'utf8'));
  assert.equal(m.start_url, '/dashboard');
  assert.equal(m.id, '/'); // no cambiarlo: es lo que reconoce a la app ya instalada
  assert.ok(m.icons.some((i) => i.purpose === 'maskable'));
  for (const f of [...m.icons, ...m.screenshots]) assert.ok(existsSync(`public${f.src}`), f.src);
});
