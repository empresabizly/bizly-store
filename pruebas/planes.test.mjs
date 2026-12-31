// Ningún plan puede mostrar menos que el anterior.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

await build({ entryPoints: ['src/config/plans.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'node_modules/.tmp/planes.mjs' });
const { PLAN_FEATURES, PLAN_ORDER, canStartTrial, getPlanFeatures, isTrial, planIncludes, trialEnded } = await import('../node_modules/.tmp/planes.mjs');

test('cada plan muestra y permite todo lo del anterior', () => {
  for (let i = 1; i < PLAN_ORDER.length; i++) {
    const [a, b] = [PLAN_ORDER[i - 1], PLAN_ORDER[i]];
    const all = (p) => { const x = planIncludes(p); return [...x.adds, ...x.inherits]; };
    for (const item of all(a)) assert.ok(all(b).includes(item), `${b} no muestra: ${item}`);
    assert.equal(new Set(all(b)).size, all(b).length, `${b} repite algo`);
    for (const k of ['maxProducts', 'maxPhotos', 'designLevel', 'removeBranding', 'customCover', 'advancedStats', 'customDomain'])
      assert.ok(Number(PLAN_FEATURES[b][k]) >= Number(PLAN_FEATURES[a][k]), `${b}: ${k}`);
  }
});

test('la prueba presta el diseño pero no el espacio, y se quita al pagar', () => {
  const at = Date.now() + 5 * 86400000;
  const trial = { plan: 'basico', planExpiresAt: at, trialEndsAt: at, trialUsed: true };
  const f = getPlanFeatures(trial);
  assert.equal(f.customCover, true);
  assert.equal(f.designLevel, 1);
  assert.equal(f.maxProducts, PLAN_FEATURES.gratis.maxProducts);
  assert.equal(f.maxPhotos, PLAN_FEATURES.gratis.maxPhotos);
  assert.equal(isTrial({ ...trial, planExpiresAt: at + 30 * 86400000 }), false);
  assert.equal(getPlanFeatures({ ...trial, planExpiresAt: at + 30 * 86400000 }).maxProducts, 60);
  const past = { ...trial, planExpiresAt: 1, trialEndsAt: 1 };
  assert.equal(getPlanFeatures(past).designLevel, 0);
  assert.equal(trialEnded(past), true);
  assert.equal(canStartTrial(past), false);
});
