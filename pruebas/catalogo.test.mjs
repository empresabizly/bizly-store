// Catálogo guardado en Cloudflare: cuántas lecturas gasta y que nunca entregue algo viejo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

const out = (entry, name) => build({ entryPoints: [entry], bundle: true, format: 'esm', platform: 'node', outfile: `node_modules/.tmp/${name}.mjs` });
await out('functions/api/catalogo.js', 'catalogo');
await out('src/data/publicCatalog.ts', 'publico');
const { onRequestGet } = await import('../node_modules/.tmp/catalogo.mjs');
const { fetchCatalog } = await import('../node_modules/.tmp/publico.mjs');

let catalogAt, price, reads, broken;
const saved = new Map();
globalThis.caches = {
  default: {
    match: async (k) => saved.get(k.url)?.clone(),
    put: async (k, r) => void saved.set(k.url, r),
  },
};
const reply = (b, status = 200) => new Response(JSON.stringify(b), { status, headers: { 'Content-Type': 'application/json' } });
const visit = async (id = 'luna') => {
  const waits = [];
  const res = await onRequestGet({ request: new Request(`https://x.mx/api/catalogo?tienda=${id}`), waitUntil: (p) => waits.push(p) });
  await Promise.all(waits);
  return res;
};
globalThis.fetch = async (url, init) => {
  url = String(url);
  if (url.startsWith('/api/')) return visit(new URL(url, 'https://x.mx').searchParams.get('tienda'));
  if (broken) return reply({}, 429);
  if (url.includes(':runQuery')) {
    const kind = JSON.parse(init.body).structuredQuery.from[0].collectionId;
    reads.push(kind);
    if (kind === 'categories') return reply([{ readTime: 'x' }]);
    return reply([
      {
        document: {
          fields: {
            id: { stringValue: 'p1' }, name: { stringValue: 'Boli "ñ"' }, price: { integerValue: String(price) }, available: { booleanValue: false },
            images: { arrayValue: { values: [{ mapValue: { fields: { url: { stringValue: 'u' }, id: { stringValue: 'i' } } } }] } },
            options: { arrayValue: {} }, weight: { doubleValue: 1.5 },
          },
        },
      },
    ]);
  }
  reads.push('business');
  return url.endsWith('/luna') ? reply({ fields: { catalogAt: { integerValue: String(catalogAt) } }, updateTime: 't' }) : reply({}, 404);
};
test.beforeEach(() => {
  [catalogAt, price, reads, broken] = [1, 25, [], false];
  saved.clear();
});

test('la segunda visita ya no lee los productos', async () => {
  await visit();
  assert.deepEqual(reads, ['business', 'products', 'categories']);
  const again = await visit();
  assert.deepEqual(reads.slice(3), ['business']);
  assert.equal(again.headers.get('X-Catalogo'), 'guardado');
  assert.equal(again.headers.get('Cache-Control'), 'no-store');
});

test('un cambio del dueño se ve en la siguiente visita', async () => {
  assert.equal((await fetchCatalog('luna')).products[0].price, 25);
  [catalogAt, price] = [2, 30];
  assert.equal((await fetchCatalog('luna')).products[0].price, 30);
});

test('los productos llegan completos, igual que de Firestore', async () => {
  const expected = { products: [{ id: 'p1', name: 'Boli "ñ"', price: 25, available: false, images: [{ url: 'u', id: 'i' }], options: [], weight: 1.5 }], categories: [] };
  assert.deepEqual(await fetchCatalog('luna'), expected);
  assert.deepEqual(await fetchCatalog('luna'), expected);
});

test('si algo falla, avisa para leer directo y no guarda el error', async () => {
  broken = true;
  assert.equal(await fetchCatalog('luna'), null);
  assert.equal(saved.size, 0);
  broken = false;
  assert.equal(await fetchCatalog('otra'), null);
  assert.equal((await visit('../x')).status, 400);
});
