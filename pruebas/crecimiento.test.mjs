// Embudo, consejos, invitaciones y ejemplos; y que los números repetidos en las reglas no se separen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';

const load = async (entry) => {
  const out = `node_modules/.tmp/${entry.replace(/\W/g, '-')}.mjs`;
  await build({ entryPoints: [`src/${entry}.ts`], bundle: true, format: 'esm', platform: 'node', outfile: out, external: ['firebase/*', '../firebase/config'] });
  return import(`../${out}`);
};
const { funnel, planNumbers, salesNumbers, sumDays } = await load('growth/funnel');
const { tipsFor } = await load('growth/advice');
const { STEPS, today } = await load('growth/metrics');
const { DEMOS } = await load('demos/data');
const { PAGES, FAQ } = await load('marketing/pages');
const { PLAN_FEATURES } = await load('config/plans');
const { RESERVED } = await load('config/site');
const rules = readFileSync('firestore.rules', 'utf8');

test('las reglas usan los mismos topes que los planes', () => {
  const table = (name) => JSON.parse(new RegExp(`function ${name}[\\s\\S]*?return (\\{.*?\\})`).exec(rules)[1].replace(/'/g, '"'));
  for (const [plan, f] of Object.entries(PLAN_FEATURES)) {
    assert.equal(table('maxProducts')[plan], f.maxProducts, plan);
    assert.equal(table('maxExtraPhotos')[plan], f.maxPhotos - 1, plan);
  }
});

test('ninguna tienda puede quedarse con una dirección de la plataforma', () => {
  const routes = JSON.parse(readFileSync('public/_routes.json', 'utf8')).exclude;
  for (const word of RESERVED) assert.ok(rules.includes(`'${word}'`), `falta en las reglas: ${word}`);
  for (const p of PAGES) {
    assert.ok(RESERVED.includes(p.slug), p.slug);
    assert.ok(routes.includes(`/${p.slug}`), p.slug);
  }
  for (const s of STEPS) assert.ok(rules.includes(`'${s}'`), s);
});

test('cada guía tiene contenido propio', () => {
  const seen = new Set();
  for (const p of PAGES) {
    const text = JSON.stringify([p.intro, p.blocks, p.faq]);
    assert.ok(text.length > 1000, p.slug);
    assert.ok(p.title.length <= 65 && p.description.length <= 160, `${p.slug}: ${p.title.length}/${p.description.length}`);
    assert.ok(DEMOS.some((d) => d.key === p.demo));
    for (const s of p.blocks.flatMap((b) => [...(b.p || []), ...(b.list || [])]).concat(p.faq.map((f) => f.a))) {
      assert.ok(!seen.has(s), `repetido: ${s}`);
      seen.add(s);
    }
  }
  assert.ok(FAQ.length >= 5);
});

test('las tiendas de ejemplo tienen fotos y diseños distintos', () => {
  const looks = DEMOS.map((d) => d.business.studio?.preset || d.engine);
  assert.equal(new Set(looks).size, DEMOS.length);
  for (const d of DEMOS) {
    assert.equal(d.business.whatsapp, '');
    for (const p of d.products) assert.ok(existsSync(`public${p.imageUrl}`), p.imageUrl);
    assert.ok(existsSync(`public/demos/larga-${d.key}.webp`), d.key);
  }
});

test('embudo: suma días, saca porcentajes y señala la fuga solo con gente suficiente', () => {
  const total = sumDays([{ visita: 60, clic_crear: 20 }, { visita: 40, clic_crear: 30, registro: 40, tienda: 10 }]);
  const { rows, worst } = funnel(total);
  assert.deepEqual(rows.slice(0, 4).map((r) => [r.value, r.rate]), [[100, null], [50, 0.5], [40, 0.8], [10, 0.25]]);
  assert.equal(worst, 'tienda');
  assert.equal(funnel({ visita: 3, clic_crear: 0 }).worst, null);
  assert.match(today(Date.UTC(2027, 0, 1, 3)), /^2026-12-31$/);
});

test('suscriptores: la prueba no cuenta como pago', () => {
  const later = Date.now() + 1e9;
  const shops = [
    { id: 'a', plan: 'basico', planExpiresAt: later, productCount: 5 },
    { id: 'b', plan: 'basico', planExpiresAt: later, trialEndsAt: later },
    { id: 'c', plan: 'negocio', planExpiresAt: 1 },
  ];
  const pay = (businessId) => ({ businessId, status: 'aprobado', amount: 49 });
  const n = planNumbers(shops, [pay('a'), pay('a'), pay('c'), { businessId: 'c', status: 'devuelto', amount: 299 }]);
  assert.deepEqual([n.basico, n.negocio, n.trials, n.payers, n.renewed, n.lost, n.income], [1, 0, 1, 2, 1, 1, 147]);
});

test('consejos: salen de lo que hay, nunca al revés', () => {
  const now = Date.now();
  const shop = { plan: 'gratis' };
  const p = (x = {}) => ({ id: 'x', name: 'Taza', imageUrl: 'u', description: 'Barro', category: 'A', available: true, ...x });
  const ids = (products, orders = []) => tipsFor(shop, products, orders, now).map((t) => t.id);
  assert.deepEqual(ids([p()]), ['variedad']);
  assert.ok(ids([p({ imageUrl: undefined })]).includes('fotos'));
  assert.equal(ids([p()], [{ status: 'nuevo', createdAt: now - 2 * 86400000 }])[0], 'pedidos');
  assert.ok(!ids([p()], [{ status: 'nuevo', createdAt: now - 1000 }]).includes('pedidos'));
  assert.ok(ids(Array.from({ length: 10 }, () => p())).includes('lleno'));
});

test('ventas: separa el mes, y lo devuelto no se suma', () => {
  const now = new Date(2026, 11, 31, 2).getTime();
  const pay = (status, amount, month, day) => ({ businessId: 'a', status, amount, createdAt: new Date(2026, month, day).getTime() });
  const list = [pay('aprobado', 49, 11, 30), pay('aprobado', 129, 11, 1), pay('aprobado', 299, 10, 30), pay('devuelto', 49, 11, 30), pay('sin_tienda', 49, 11, 30)];
  assert.deepEqual(salesNumbers(list, now), { month: { count: 2, amount: 178 }, total: { count: 3, amount: 477 } });
  assert.deepEqual(salesNumbers([], now), { month: { count: 0, amount: 0 }, total: { count: 0, amount: 0 } });
});
