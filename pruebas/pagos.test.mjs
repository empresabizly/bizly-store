// Cobro con Mercado Pago, contra un Mercado Pago y un Firestore de mentira.
import test, { beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, createVerify } from 'node:crypto';
import { build } from 'esbuild';

const file = (f) => ({ entryPoints: [`functions/api/${f}.js`], bundle: true, format: 'esm', platform: 'node', outfile: `node_modules/.tmp/${f}.mjs` });
for (const f of ['pagar', 'mercadopago', 'confirmar-pago']) await build(file(f));
const pagar = await import('../node_modules/.tmp/pagar.mjs');
const aviso = await import('../node_modules/.tmp/mercadopago.mjs');
const confirmar = await import('../node_modules/.tmp/confirmar-pago.mjs');

const { privateKey, publicKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
const env = {
  MP_ACCESS_TOKEN: 'APP_USR-x',
  FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'a@b', private_key: privateKey.export({ type: 'pkcs8', format: 'pem' }) }),
};
const DAY = 86400000;
let db, payments, sent, race, tags;
const val = (v) => ('integerValue' in v ? Number(v.integerValue) : v.stringValue ?? v.doubleValue ?? v.booleanValue);
const enc = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? { integerValue: String(v) } : { stringValue: v }]));
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status });

globalThis.fetch = async (url, init = {}) => {
  const u = new URL(url);
  if (u.host === 'identitytoolkit.googleapis.com') {
    const { idToken } = JSON.parse(init.body);
    return idToken === 'malo' ? reply({}, 400) : reply({ users: [{ localId: idToken, email: `${idToken}@x.mx` }] });
  }
  if (u.host === 'oauth2.googleapis.com') {
    const [h, c, s] = new URLSearchParams(init.body).get('assertion').split('.');
    assert.ok(createVerify('RSA-SHA256').update(`${h}.${c}`).verify(publicKey, s, 'base64url'), 'firma válida');
    return reply({ access_token: 'servidor' });
  }
  if (u.host === 'api.mercadopago.com') {
    assert.equal(init.headers.Authorization, 'Bearer APP_USR-x');
    if (u.pathname === '/checkout/preferences') {
      sent = JSON.parse(init.body);
      return reply({ init_point: 'https://mp/pagar' });
    }
    if (u.pathname === '/users/me') return reply({ tags });
    const p = payments[u.pathname.split('/').pop()];
    return p ? reply(p) : reply({}, 404);
  }
  const path = decodeURIComponent(u.pathname).split('/documents')[1];
  if (path === ':commit') {
    assert.equal(init.headers.Authorization, 'Bearer servidor');
    if (race) race = race() || null;
    const { writes } = JSON.parse(init.body);
    const key = (n) => n.split('/documents/')[1];
    for (const w of writes) {
      const pre = w.currentDocument;
      if (!pre) continue;
      const doc = db[key(w.update.name)];
      if (pre.exists === false && doc) return reply({ error: { status: 'ALREADY_EXISTS' } }, 409);
      if (pre.updateTime && doc?.t !== pre.updateTime) return reply({ error: { status: 'FAILED_PRECONDITION' } }, 400);
    }
    for (const w of writes) {
      if (w.delete) delete db[key(w.delete)];
      else {
        const k = key(w.update.name);
        db[k] = { ...(db[k] || {}), ...Object.fromEntries(Object.entries(w.update.fields).map(([a, b]) => [a, val(b)])), t: `${Math.random()}` };
      }
    }
    return reply({});
  }
  const doc = db[path.slice(1)];
  if (!doc) return reply({}, 404);
  const { t, ...data } = doc;
  return reply({ fields: enc(data), updateTime: t });
};

beforeEach(() => {
  race = null;
  tags = ['normal'];
  sent = null;
  db = {
    'businesses/luna': { ownerId: 'ana', plan: 'gratis', t: '1' },
    'businesses/mia': { ownerId: 'jefe', plan: 'negocio', t: '1' },
    'paymentRequests/luna': { t: '1' },
  };
  payments = { 1: { id: 1, status: 'approved', currency_id: 'MXN', transaction_amount: 897, external_reference: 'bizly|luna|negocio|3|897' } };
});

const post = (mod, body, { token = 'ana', path = '', e = env } = {}) =>
  mod
    .onRequestPost({ env: e, request: new Request(`https://store.x.mx/api/x${path}`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(body) }) })
    .then(async (r) => ({ code: r.status, ...(await r.json()) }));
const near = (a, b) => assert.ok(Math.abs(a - b) < 5000, `${a} vs ${b}`);

test('crear pago: precio del servidor, solo el dueño y solo opciones válidas', async () => {
  const ok = await post(pagar, { businessId: 'luna', plan: 'emprendedor', months: 3, amount: 1 });
  assert.equal(ok.url, 'https://mp/pagar');
  assert.equal(sent.items[0].unit_price, 387);
  assert.equal(sent.external_reference, 'bizly|luna|emprendedor|3|387');
  assert.equal(sent.notification_url, 'https://store.x.mx/api/mercadopago');
  assert.equal((await post(pagar, { businessId: 'luna', plan: 'negocio', months: 1 }, { token: 'beto' })).code, 403);
  assert.equal((await post(pagar, { businessId: 'luna', plan: 'negocio', months: 1 }, { token: 'malo' })).code, 401);
  assert.equal((await post(pagar, { businessId: 'luna', plan: 'gratis', months: 1 })).code, 400);
  assert.equal((await post(pagar, { businessId: 'luna', plan: 'negocio', months: -1 })).code, 400);
  assert.equal((await post(pagar, { businessId: '../admins/x', plan: 'negocio', months: 1 })).code, 400);
  assert.equal((await post(pagar, { businessId: 'mia', plan: 'negocio', months: 1 }, { token: 'jefe' })).code, 409);
  assert.equal((await post(pagar, {}, { e: {} })).code, 503);
  assert.deepEqual(await (await pagar.onRequestGet({ env })).json(), { activo: true, mercadoPago: 'listo', firebase: 'listo' });
  assert.deepEqual(await (await pagar.onRequestGet({ env: { MP_ACCESS_TOKEN: 'x', FIREBASE_SERVICE_ACCOUNT: '{' } })).json(), { activo: false, mercadoPago: 'listo', firebase: 'falta' });
  // La clave de prueba no enciende el cobro: regalaría planes.
  assert.deepEqual(await (await pagar.onRequestGet({ env: { ...env, MP_ACCESS_TOKEN: ' TEST-1' } })).json(), { activo: false, mercadoPago: 'prueba', firebase: 'listo' });
});

test('pago aprobado: activa el plan una sola vez, aunque avisen varias', async () => {
  const first = await post(aviso, { type: 'payment', data: { id: '1' } });
  assert.equal(first.status, 'activado');
  assert.equal(db['businesses/luna'].plan, 'negocio');
  assert.equal(db['businesses/luna'].ownerId, 'ana');
  near(db['businesses/luna'].planExpiresAt, Date.now() + 90 * DAY);
  assert.equal(db['paymentRequests/luna'], undefined);
  const until = db['businesses/luna'].planExpiresAt;
  await post(aviso, {}, { path: '?data.id=1&type=payment' });
  assert.equal((await post(confirmar, { paymentId: '1' })).status, 'activado');
  assert.equal(db['businesses/luna'].planExpiresAt, until);
});

test('con cuentas o dinero de prueba no se cobra ni se activa', async () => {
  tags = ['normal', 'test_user'];
  assert.equal((await post(pagar, { businessId: 'luna', plan: 'basico', months: 1 })).code, 502);
  assert.equal(sent, null);
  payments[1] = { ...payments[1], live_mode: false };
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).status, 'rechazado');
  assert.notEqual(db['businesses/luna'].plan, 'negocio');
});

test('pago anual: cobra 10 meses, da 365 días y la devolución los quita', async () => {
  for (const [plan, price] of [['basico', 490], ['emprendedor', 1290], ['negocio', 2990]]) {
    assert.equal((await post(pagar, { businessId: 'luna', plan, months: 12 })).code ?? 200, 200);
    assert.equal(sent.items[0].unit_price, price);
    assert.match(sent.items[0].title, /1 año/);
  }
  payments[1] = { ...payments[1], external_reference: 'bizly|luna|basico|12|490', transaction_amount: 490 };
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).status, 'activado');
  near(db['businesses/luna'].planExpiresAt, Date.now() + 365 * DAY);
  payments[1] = { ...payments[1], status: 'refunded' };
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).status, 'devuelto');
  near(db['businesses/luna'].planExpiresAt, Date.now());
});

test('quien pagó el año no pierde sus días al subir de plan, ni puede bajar por error', async () => {
  // 300 días de Básico ($49) valen 114 de Emprendedor ($129).
  Object.assign(db['businesses/luna'], { plan: 'basico', planExpiresAt: Date.now() + 300 * DAY });
  payments[1] = { ...payments[1], external_reference: 'bizly|luna|emprendedor|1|129', transaction_amount: 129 };
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).status, 'activado');
  assert.equal(db['businesses/luna'].plan, 'emprendedor');
  near(db['businesses/luna'].planExpiresAt, Date.now() + (30 + 114) * DAY);

  Object.assign(db['businesses/luna'], { plan: 'negocio', planExpiresAt: Date.now() + 300 * DAY });
  assert.equal((await post(pagar, { businessId: 'luna', plan: 'basico', months: 1 })).code, 409);

  // Renovar el año dos veces: 730 días.
  Object.assign(db['businesses/luna'], { plan: 'negocio', planExpiresAt: Date.now() + 365 * DAY });
  payments[1] = { ...payments[1], id: 77, external_reference: 'bizly|luna|negocio|12|2990', transaction_amount: 2990 };
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).status, 'activado');
  near(db['businesses/luna'].planExpiresAt, Date.now() + 730 * DAY);
});

test('renovar suma los días que quedaban', async () => {
  Object.assign(db['businesses/luna'], { plan: 'negocio', planExpiresAt: Date.now() + 10 * DAY });
  await post(aviso, { type: 'payment', data: { id: '1' } });
  near(db['businesses/luna'].planExpiresAt, Date.now() + 100 * DAY);
});

test('si la tienda cambia mientras se guarda, reintenta sin perder nada', async () => {
  race = () => void Object.assign(db['businesses/luna'], { tagline: 'nuevo', t: '2' });
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).status, 'activado');
  assert.equal(db['businesses/luna'].tagline, 'nuevo');
  assert.equal(db['businesses/luna'].plan, 'negocio');
});

test('no activa: pendiente, rechazado, incompleto, de otra venta o inventado', async () => {
  const base = payments[1];
  payments = {
    2: { ...base, id: 2, status: 'pending' },
    3: { ...base, id: 3, status: 'rejected' },
    4: { ...base, id: 4, transaction_amount: 10 },
    5: { ...base, id: 5, external_reference: 'otra cosa' },
    6: { ...base, id: 6, currency_id: 'USD' },
  };
  const status = {};
  for (const id of [2, 3, 4, 5, 6, 99, '../x']) status[id] = (await post(confirmar, { paymentId: String(id) })).status;
  assert.deepEqual(Object.values(status), ['pendiente', 'rechazado', 'rechazado', 'ajeno', 'rechazado', 'ajeno', 'ajeno']);
  assert.equal(db['businesses/luna'].plan, 'gratis');
});

test('OXXO: pendiente primero, y se activa cuando se acredita', async () => {
  payments[1].status = 'pending';
  assert.equal((await post(confirmar, { paymentId: '1' })).status, 'pendiente');
  payments[1].status = 'approved';
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).status, 'activado');
});

test('devolución: quita solo el tiempo de ese pago, una vez', async () => {
  Object.assign(db['businesses/luna'], { plan: 'negocio', planExpiresAt: Date.now() + 10 * DAY });
  await post(aviso, { type: 'payment', data: { id: '1' } });
  payments[1].status = 'refunded';
  await post(aviso, { type: 'payment', data: { id: '1' } });
  await post(aviso, { type: 'payment', data: { id: '1' } });
  near(db['businesses/luna'].planExpiresAt, Date.now() + 10 * DAY);
  assert.equal(db['payments/1'].status, 'devuelto');
});

test('otros avisos se ignoran y un fallo pide reintento', async () => {
  assert.equal((await post(aviso, { type: 'plan' })).code, 200);
  const real = globalThis.fetch;
  globalThis.fetch = (u, i) => (String(u).includes('mercadopago') ? Promise.resolve(reply({}, 500)) : real(u, i));
  assert.equal((await post(aviso, { type: 'payment', data: { id: '1' } })).code, 500);
  globalThis.fetch = real;
});
