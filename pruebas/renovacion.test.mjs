// Recordatorio de renovación: a quién, cuándo y con qué palabras.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

await build({ entryPoints: ['src/growth/renewal.ts'], bundle: true, format: 'esm', platform: 'node', outfile: 'node_modules/.tmp/renovar.mjs' });
const { renewalFor, reminderMessage } = await import('../node_modules/.tmp/renovar.mjs');
const DAY = 86400000;
const now = Date.now();
const shop = (days, extra = {}) => ({ id: 'luna', name: 'Luna', plan: 'emprendedor', planExpiresAt: now + days * DAY, ...extra });

test('avisa a 7 días, insiste a 3 y deja de insistir a las dos semanas', () => {
  assert.equal(renewalFor(shop(8), now), null);
  assert.equal(renewalFor(shop(6.5), now).level, 'aviso');
  assert.match(renewalFor(shop(6.5), now).title, /en 6 días/);
  assert.equal(renewalFor(shop(2.5), now).level, 'urgente');
  assert.match(renewalFor(shop(1.5), now).title, /mañana/);
  assert.match(renewalFor(shop(0.4), now).title, /hoy/);
  assert.equal(renewalFor(shop(-1), now).level, 'vencido');
  assert.equal(renewalFor(shop(-15), now), null);
});

test('no molesta a quien no paga ni a quien no vence', () => {
  assert.equal(renewalFor({ id: 'a', plan: 'gratis' }, now), null);
  assert.equal(renewalFor({ id: 'a', plan: 'negocio' }, now), null);
});

test('la prueba tiene su propio mensaje', () => {
  const ends = now + 2 * DAY;
  assert.match(renewalFor({ id: 'a', name: 'A', plan: 'basico', planExpiresAt: ends, trialEndsAt: ends }, now).title, /prueba termina/);
  const ended = now - DAY;
  assert.match(renewalFor({ id: 'a', name: 'A', plan: 'basico', planExpiresAt: ended, trialEndsAt: ended }, now).title, /Terminó tu prueba/);
  assert.match(reminderMessage(shop(2), 'https://x.mx/plan', now), /Luna[\s\S]*https:\/\/x\.mx\/plan/);
});
