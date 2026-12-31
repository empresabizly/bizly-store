// Ningún plan puede mostrar menos que el anterior.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

await build({ entryPoints: ['src/config/plans.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'node_modules/.tmp/planes.mjs' });
const { PLAN_FEATURES, PLAN_ORDER, planIncludes } = await import('../node_modules/.tmp/planes.mjs');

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
