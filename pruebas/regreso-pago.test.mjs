// Regresar de Mercado Pago sin usar su botón: la pantalla debe saber si el plan ya cambió.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

await build({ entryPoints: ['src/utils/pendingPayment.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'node_modules/.tmp/pendiente.mjs' });
const store = {};
globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => (store[k] = v), removeItem: (k) => delete store[k] };
const { savePending, readPending, clearPending, isPaid } = await import('../node_modules/.tmp/pendiente.mjs');
const DAY = 86400000;

test('distingue un pago acreditado de una tienda que sigue igual', () => {
  const luna = { id: 'luna', plan: 'gratis' };
  const p = savePending(luna);
  assert.equal(isPaid(p, luna), false);
  assert.equal(isPaid(p, { ...luna, plan: 'basico', planExpiresAt: Date.now() + 30 * DAY }), true);
  assert.equal(isPaid(p, { id: 'otra', plan: 'basico', planExpiresAt: Date.now() + 30 * DAY }), false);
  const paid = { id: 'luna', plan: 'basico', planExpiresAt: Date.now() + 5 * DAY };
  const again = savePending(paid);
  assert.equal(isPaid(again, paid), false);
  assert.equal(isPaid(again, { ...paid, planExpiresAt: paid.planExpiresAt + 30 * DAY }), true); // renovación
});

test('el pago pendiente es de esa tienda y se olvida en una hora', () => {
  savePending({ id: 'luna', plan: 'gratis' });
  assert.ok(readPending('luna'));
  assert.equal(readPending('sol'), null);
  assert.equal(readPending('luna', Date.now() + 61 * 60000), null);
  clearPending();
  assert.equal(readPending('luna'), null);
});
