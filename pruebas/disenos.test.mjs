// Las recetas de diseño: que sean distintas de verdad, que respeten el plan y
// que una configuración dañada nunca tire una tienda.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

await build({ entryPoints: ['src/config/recipes.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'node_modules/.tmp/recetas.mjs' });
await build({ entryPoints: ['src/config/studio.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'node_modules/.tmp/studio.mjs' });
const { PRESETS, ENGINE_RECIPES, applyPreset, resolveRecipe } = await import('../node_modules/.tmp/recetas.mjs');
const { toneVars } = await import('../node_modules/.tmp/studio.mjs');

const shape = (r) => [r.nav.layout, r.card, r.footer.layout, ...r.sections.map((s) => `${s.type}:${s.layout}`)].join('|');
const biz = (x = {}) => ({ id: 'a', name: 'A', category: 'moda', plan: 'negocio', ...x });

test('los 4 motores y los 8 diseños tienen estructura propia', () => {
  const engines = Object.values(ENGINE_RECIPES);
  assert.equal(new Set(engines.map(shape)).size, 4);
  assert.equal(new Set(engines.map((r) => r.sections[0].layout)).size, 4);
  assert.equal(PRESETS.length, 8);
  assert.equal(new Set(PRESETS.map((p) => shape(p.recipe))).size, 8);
  assert.equal(new Set(PRESETS.map((p) => p.recipe.sections[0].layout)).size, 8);
});

test('Studio solo se ve con el nivel del plan Negocio y encendido', () => {
  const studio = { ...PRESETS[4].recipe, active: true };
  assert.equal(resolveRecipe(biz({ studio }), {}, 3).card, 'marco');
  assert.equal(resolveRecipe(biz({ studio }), {}, 2).card, 'boutique');
  assert.equal(resolveRecipe(biz({ studio: { ...studio, active: false } }), {}, 3).card, 'boutique');
});

test('una configuración dañada se repara en vez de fallar', () => {
  const studio = { active: true, card: 'x', style: { background: 'rojo', headingFont: '?' }, sections: [null, { type: 'nada' }, { type: 'portada', layout: 'zzz' }] };
  const r = resolveRecipe(biz({ studio }), {}, 3);
  assert.equal(r.card, 'boutique');
  assert.equal(r.style.background, '#FFFFFF');
  assert.deepEqual(r.sections.map((s) => s.layout), ['editorial']);
});

test('el orden y lo oculto que ya eligió el dueño se respetan', () => {
  const r = resolveRecipe(biz({ sectionOrder: ['catalogo', 'destacados', 'promociones', 'nuevos_lanzamientos'], hiddenSections: ['promociones'] }), {}, 0);
  const slots = r.sections.filter((s) => s.slot);
  assert.equal(slots[0].slot, 'catalogo');
  assert.equal(slots.find((s) => s.slot === 'promociones').hidden, true);
});

test('cambiar de diseño conserva textos y fotos', () => {
  const start = { ...PRESETS[0].recipe, active: true };
  start.sections = [...start.sections.map((s) => (s.type === 'portada' ? { ...s, title: 'Hola', imageUrl: 'u' } : s)), { id: 'b', type: 'banner', layout: 'franja', title: 'Promo' }];
  for (const p of PRESETS) {
    const next = applyPreset(start, p);
    assert.equal(next.sections[0].title, 'Hola');
    assert.equal(next.sections[0].imageUrl, 'u');
    assert.ok(next.sections.some((s) => s.title === 'Promo'), p.key);
    assert.equal(new Set(next.sections.map((s) => s.id)).size, next.sections.length);
  }
});

test('texto y botones siempre se leen, con cualquier color', () => {
  const lum = (h) => {
    const f = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
    const n = parseInt(h.slice(1), 16);
    return 0.2126 * f(n >> 16) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
  };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const background of ['#FFFFFF', '#101114', '#808080', '#FFE600', '#C2185B'])
    for (const brand of ['#FFFFFF', '#000000', '#808080', '#FFE600', '#C2185B'])
      for (const tone of ['base', 'suave', 'oscuro', 'marca']) {
        const v = toneVars({ ...ENGINE_RECIPES.fashion.style, background, ink: background }, brand, tone);
        assert.ok(ratio(v['--ink'], v['--store-bg']) >= 3, `texto ${background} ${brand} ${tone}`);
        assert.ok(ratio(v['--accent-on'], v['--accent']) >= 3, `botón ${background} ${brand} ${tone}`);
      }
});

test('lo que regresa Firestore (llaves en otro orden, sin vacíos) no cuenta como cambio', async () => {
  await build({ entryPoints: ['src/utils/fingerprint.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'node_modules/.tmp/huella.mjs' });
  const { fingerprint } = await import('../node_modules/.tmp/huella.mjs');
  const draft = { studio: { nav: { tone: 'base', layout: 'linea' }, sections: [{ type: 'portada', id: 'a', title: undefined }] }, primaryColor: '#111111' };
  const stored = { primaryColor: '#111111', studio: { sections: [{ id: 'a', type: 'portada' }], nav: { layout: 'linea', tone: 'base' } } };
  assert.equal(fingerprint(draft), fingerprint(stored));
  const moved = { ...stored, studio: { ...stored.studio, sections: [{ id: 'b', type: 'banner' }, { id: 'a', type: 'portada' }] } };
  assert.notEqual(fingerprint(moved), fingerprint({ ...moved, studio: { ...moved.studio, sections: [...moved.studio.sections].reverse() } }));
});
