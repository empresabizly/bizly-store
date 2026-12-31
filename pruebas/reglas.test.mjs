// Pruebas de firestore.rules contra el simulador oficial de Firebase.
// Corren solas en GitHub con cada cambio (ver .github/workflows/revision.yml).
import { readFileSync } from 'node:fs';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { arrayUnion, addDoc, collection, deleteDoc, doc, getDoc, getDocs, increment, query, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore';

const DAY = 86400000;
let env;
const as = (uid) => env.authenticatedContext(uid).firestore();
const guest = () => env.unauthenticatedContext().firestore();
const seed = (fn) => env.withSecurityRulesDisabled((c) => fn(c.firestore()));

before(async () => {
  env = await initializeTestEnvironment({ projectId: 'demo-bizly', firestore: { rules: readFileSync('firestore.rules', 'utf8') } });
});
after(() => env.cleanup());

const shop = (id, ownerId, extra = {}) => ({ id, slug: id, ownerId, name: id, whatsapp: '523300000000', plan: 'gratis', createdAt: 1, ...extra });

beforeEach(async () => {
  await env.clearFirestore();
  await seed(async (db) => {
    await setDoc(doc(db, 'businesses/luna'), shop('luna', 'ana'));
    await setDoc(doc(db, 'businesses/sol'), shop('sol', 'beto'));
    await setDoc(doc(db, 'admins/jefe'), { activo: true });
    await setDoc(doc(db, 'products/p1'), { id: 'p1', businessId: 'luna', price: 10 });
    await setDoc(doc(db, 'coupons/c1'), { businessId: 'luna', code: 'A', value: 10, usageCount: 0 });
    await setDoc(doc(db, 'accessCodes/AMIGO15'), { code: 'AMIGO15', plan: 'emprendedor', durationDays: 15, maxUses: 1, usedCount: 0, active: true });
  });
});

test('crear negocio: solo en plan gratis y a tu nombre', async () => {
  await assertSucceeds(setDoc(doc(as('caro'), 'businesses/nube'), shop('nube', 'caro')));
  await assertFails(setDoc(doc(as('caro'), 'businesses/nube2'), shop('nube2', 'caro', { plan: 'negocio' })));
  await assertFails(setDoc(doc(as('caro'), 'businesses/nube3'), shop('nube3', 'ana')));
  await assertFails(setDoc(doc(as('caro'), 'businesses/luna'), shop('luna', 'caro')));
});

test('enlace y dominio: nombres reservados no, y solo el administrador conecta dominios', async () => {
  for (const bad of ['dashboard', 'login', 'Nube', 'a', 'con espacio'])
    await assertFails(setDoc(doc(as('caro'), 'businesses', bad), shop(bad, 'caro')));
  await assertFails(setDoc(doc(as('caro'), 'businesses/nube'), shop('nube', 'caro', { customDomain: 'www.banco.com' })));
  await assertFails(setDoc(doc(as('caro'), 'businesses/nube'), { ...shop('nube', 'caro'), slug: 'luna' }));
  const luna = doc(as('ana'), 'businesses/luna');
  await assertSucceeds(updateDoc(luna, { domainRequest: 'www.luna.com' }));
  await assertFails(updateDoc(luna, { customDomain: 'www.luna.com' }));
  await assertFails(updateDoc(luna, { slug: 'sol' }));
  await assertSucceeds(updateDoc(doc(as('jefe'), 'businesses/luna'), { customDomain: 'www.luna.com', domainRequest: null }));
  await assertSucceeds(getDocs(query(collection(guest(), 'businesses'), where('customDomain', '==', 'www.luna.com'))));
});

test('el dueño guarda su diseño, pero no puede regalarse un plan', async () => {
  const luna = doc(as('ana'), 'businesses/luna');
  await assertSucceeds(updateDoc(luna, { design: { font: 'lujo' }, primaryColor: '#000000' }));
  await assertFails(updateDoc(luna, { plan: 'negocio' }));
  await assertFails(updateDoc(luna, { planExpiresAt: Date.now() + 999 * DAY }));
  await assertFails(updateDoc(luna, { trialUsed: false }));
  await assertFails(updateDoc(doc(as('beto'), 'businesses/luna'), { design: {} }));
});

test('prueba: una vez, máximo 7 días, solo Básico, y no se repite borrando la tienda', async () => {
  const luna = doc(as('ana'), 'businesses/luna');
  const trial = (plan, days, extra = {}) => { const t = Date.now() + days * DAY; return { plan, planExpiresAt: t, trialEndsAt: t, trialUsed: true, ...extra }; };
  await assertFails(updateDoc(luna, trial('negocio', 7)));
  await assertFails(updateDoc(luna, trial('emprendedor', 7)));
  await assertFails(updateDoc(luna, trial('basico', 14)));
  await assertFails(updateDoc(luna, trial('basico', 7, { trialEndsAt: 1 })));
  await assertFails(updateDoc(luna, trial('basico', 7, { trialUsed: false })));
  await assertSucceeds(updateDoc(luna, trial('basico', 7)));
  await assertFails(updateDoc(luna, trial('basico', 7)));
  await assertFails(updateDoc(luna, { trialEndsAt: 1 }));
  await assertFails(deleteDoc(luna));
  await assertFails(setDoc(doc(as('caro'), 'businesses/nube'), shop('nube', 'caro', { trialEndsAt: 1 })));
});

const redeem = (db, shopId, days = 15) => {
  const b = writeBatch(db);
  b.update(doc(db, 'accessCodes/AMIGO15'), { usedCount: increment(1) });
  b.update(doc(db, `businesses/${shopId}`), {
    plan: 'emprendedor',
    planExpiresAt: Date.now() + days * DAY,
    redeemedCodes: arrayUnion('AMIGO15'),
    lastRedeemedCode: 'AMIGO15',
  });
  return b.commit();
};

test('código de acceso: funciona, respeta días y usos', async () => {
  await assertFails(redeem(as('ana'), 'luna', 90));
  await assertSucceeds(redeem(as('ana'), 'luna'));
  await assertFails(redeem(as('beto'), 'sol'));
  await assertFails(getDocs(collection(as('ana'), 'accessCodes')));
});

test('administrador activa planes y crea códigos', async () => {
  const db = as('jefe');
  await assertSucceeds(updateDoc(doc(db, 'businesses/luna'), { plan: 'negocio', planExpiresAt: Date.now() + 30 * DAY }));
  await assertSucceeds(setDoc(doc(db, 'accessCodes/NUEVO'), { code: 'NUEVO' }));
  await assertSucceeds(getDocs(collection(db, 'paymentRequests')));
  await assertFails(setDoc(doc(as('ana'), 'admins/ana'), { activo: true }));
});

test('datos de cobro: el cliente los ve, solo el administrador los cambia', async () => {
  await assertSucceeds(setDoc(doc(as('jefe'), 'config/pagos'), { bank: 'X' }));
  await assertSucceeds(getDoc(doc(as('ana'), 'config/pagos')));
  await assertFails(getDoc(doc(guest(), 'config/pagos')));
  await assertFails(setDoc(doc(as('ana'), 'config/pagos'), { account: 'robado' }));
});

test('aviso de pago: solo del propio negocio y no activa nada', async () => {
  const req = { businessId: 'luna', businessName: 'Luna', ownerId: 'ana', plan: 'basico', months: 1, amount: 49, createdAt: 1 };
  await assertSucceeds(getDoc(doc(as('ana'), 'paymentRequests/luna')));
  await assertSucceeds(setDoc(doc(as('ana'), 'paymentRequests/luna'), req));
  await assertSucceeds(setDoc(doc(as('ana'), 'paymentRequests/luna'), { ...req, months: 3 }));
  await assertFails(setDoc(doc(as('beto'), 'paymentRequests/luna'), { ...req, ownerId: 'beto' }));
  await assertFails(getDoc(doc(as('beto'), 'paymentRequests/luna')));
  await assertFails(deleteDoc(doc(as('ana'), 'paymentRequests/luna')));
  await assertSucceeds(deleteDoc(doc(as('jefe'), 'paymentRequests/luna')));
});

test('productos: nadie toca ni se lleva los de otra tienda', async () => {
  await assertSucceeds(setDoc(doc(as('ana'), 'products/p2'), { businessId: 'luna', price: 5 }));
  await assertSucceeds(setDoc(doc(as('ana'), 'products/p1'), { id: 'p1', businessId: 'luna', price: 20 }));
  await assertFails(setDoc(doc(as('beto'), 'products/p1'), { id: 'p1', businessId: 'sol', price: 1 }));
  await assertFails(deleteDoc(doc(as('beto'), 'products/p1')));
});

test('pedidos: el cliente pide sin cuenta y solo el dueño los lee', async () => {
  const order = { businessId: 'luna', items: [{ productId: 'p1', name: 'x', price: 10, quantity: 1 }], total: 10, customerName: 'Cliente', customerPhone: null, status: 'nuevo', createdAt: Date.now() };
  const ref = await assertSucceeds(addDoc(collection(guest(), 'orders'), order));
  await assertFails(addDoc(collection(guest(), 'orders'), { ...order, businessId: 'no-existe' }));
  await assertFails(addDoc(collection(guest(), 'orders'), { ...order, items: [] }));
  await assertSucceeds(getDoc(doc(as('ana'), `orders/${ref.id}`)));
  await assertFails(getDoc(doc(as('beto'), `orders/${ref.id}`)));
});

test('cupones y visitas', async () => {
  await assertSucceeds(updateDoc(doc(guest(), 'coupons/c1'), { usageCount: 1 }));
  await assertFails(updateDoc(doc(guest(), 'coupons/c1'), { value: 100 }));
  await assertSucceeds(addDoc(collection(guest(), 'events'), { businessId: 'luna', type: 'store_view', createdAt: Date.now() }));
  await assertFails(addDoc(collection(guest(), 'events'), { businessId: 'luna', type: 'otro', createdAt: Date.now() }));
});
