import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PanelLayout from '../components/PanelLayout';
import { AccessCode, Business, PaymentConfig, PaymentRequest } from '../types';
import GrowthPanel from '../growth/GrowthPanel';
import { PAID_PLANS, PLAN_FEATURES, getEffectivePlan } from '../config/plans';

const GRANTABLE_PLANS = PAID_PLANS;
const DAY_MS = 24 * 60 * 60 * 1000;

function randomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

export default function Admin() {
  const { business, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [codes, setCodes] = useState<AccessCode[]>([]);

  const [code, setCode] = useState('');
  const [plan, setPlan] = useState<Business['plan']>('emprendedor');
  const [days, setDays] = useState('15');
  const [maxUses, setMaxUses] = useState('1');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const [slug, setSlug] = useState('');
  const [manualPlan, setManualPlan] = useState<Business['plan']>('basico');
  const [manualDays, setManualDays] = useState('30');
  const [requests, setRequests] = useState<PaymentRequest[]>([]);
  const [domains, setDomains] = useState<Business[]>([]);
  const [pay, setPay] = useState<PaymentConfig>({});
  const [payMsg, setPayMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [manualMsg, setManualMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (!authLoading && !business) navigate('/onboarding');
  }, [authLoading, business, navigate]);

  useEffect(() => {
    async function load() {
      if (!business) return;
      try {
        const adminSnap = await getDoc(doc(db, 'admins', business.ownerId));
        if (!adminSnap.exists()) {
          setIsAdmin(false);
        } else {
          setIsAdmin(true);
          const snap = await getDocs(collection(db, 'accessCodes'));
          const list = snap.docs.map((d) => d.data() as AccessCode);
          list.sort((a, b) => b.createdAt - a.createdAt);
          setCodes(list);
          const [reqSnap, paySnap, domainSnap] = await Promise.all([
            getDocs(collection(db, 'paymentRequests')),
            getDoc(doc(db, 'config', 'pagos')),
            getDocs(query(collection(db, 'businesses'), where('domainRequest', '>', ''))),
          ]);
          setRequests(reqSnap.docs.map((d) => d.data() as PaymentRequest).sort((a, b) => a.createdAt - b.createdAt));
          setDomains(domainSnap.docs.map((d) => d.data() as Business));
          if (paySnap.exists()) setPay(paySnap.data() as PaymentConfig);
        }
      } catch {
        // Si ya se confirmó que es administrador, un fallo de carga no lo saca del panel.
        setManualMsg({ ok: false, text: 'No se pudo cargar todo. Revisa que las reglas de Firestore estén publicadas.' });
      }
      setChecking(false);
    }
    load();
  }, [business]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError('');
    const normalized = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{3,20}$/.test(normalized)) {
      setError('El código debe tener de 3 a 20 letras o números, sin espacios.');
      return;
    }
    if (codes.some((c) => c.code === normalized)) {
      setError('Ya existe un código con ese nombre.');
      return;
    }
    const durationDays = Number(days);
    const uses = Number(maxUses);
    if (!durationDays || durationDays < 1 || !uses || uses < 1) {
      setError('Días y usos deben ser mayores a 0.');
      return;
    }
    setSaving(true);
    const newCode: AccessCode = {
      code: normalized,
      plan,
      durationDays,
      maxUses: uses,
      usedCount: 0,
      active: true,
      createdAt: Date.now(),
      ...(note.trim() ? { note: note.trim() } : {}),
    };
    try {
      await setDoc(doc(db, 'accessCodes', normalized), newCode);
      setCodes((prev) => [newCode, ...prev]);
      setCode('');
      setNote('');
    } catch {
      setError('No se pudo crear el código. Revisa que las reglas de Firestore estén actualizadas.');
    }
    setSaving(false);
  }

  async function toggleActive(c: AccessCode) {
    await updateDoc(doc(db, 'accessCodes', c.code), { active: !c.active });
    setCodes((prev) => prev.map((x) => (x.code === c.code ? { ...x, active: !x.active } : x)));
  }

  async function handleDelete(c: AccessCode) {
    if (!confirm(`¿Eliminar el código ${c.code}?`)) return;
    await deleteDoc(doc(db, 'accessCodes', c.code));
    setCodes((prev) => prev.filter((x) => x.code !== c.code));
  }

  /**
   * Activa un plan sumando el tiempo pagado. Si el negocio ya tiene ese mismo
   * plan vigente, los días se agregan al final para que no pierda los que le quedan.
   */
  async function grantPlan(target: Business, plan: Business['plan'], days: number): Promise<number> {
    const current = target.planExpiresAt || 0;
    const start = getEffectivePlan(target) === plan && current > Date.now() ? current : Date.now();
    const expiresAt = start + days * DAY_MS;
    await updateDoc(doc(db, 'businesses', target.id), { plan, planExpiresAt: expiresAt });
    return expiresAt;
  }

  async function approveRequest(r: PaymentRequest) {
    if (!confirm(`¿Ya te llegó el pago de $${PLAN_FEATURES[r.plan].monthlyPrice * r.months} MXN de ${r.businessName}?`)) return;
    try {
      const snap = await getDoc(doc(db, 'businesses', r.businessId));
      if (!snap.exists()) {
        setManualMsg({ ok: false, text: 'Esa tienda ya no existe.' });
        return;
      }
      const expiresAt = await grantPlan(snap.data() as Business, r.plan, r.months * 30);
      await deleteDoc(doc(db, 'paymentRequests', r.businessId));
      setRequests((prev) => prev.filter((x) => x.businessId !== r.businessId));
      setManualMsg({
        ok: true,
        text: `Listo: ${r.businessName} tiene el plan ${PLAN_FEATURES[r.plan].label} hasta el ${new Date(expiresAt).toLocaleDateString('es-MX')}.`,
      });
    } catch {
      setManualMsg({ ok: false, text: 'No se pudo activar el plan. Revisa las reglas de Firestore.' });
    }
  }

  async function dismissRequest(r: PaymentRequest) {
    if (!confirm(`¿Quitar el aviso de ${r.businessName} sin activar su plan?`)) return;
    try {
      await deleteDoc(doc(db, 'paymentRequests', r.businessId));
      setRequests((prev) => prev.filter((x) => x.businessId !== r.businessId));
    } catch {
      setManualMsg({ ok: false, text: 'No se pudo quitar el aviso. Intenta de nuevo.' });
    }
  }

  async function connectDomain(b: Business) {
    const domain = b.domainRequest!;
    if (!confirm(`¿Ya agregaste ${domain} en Cloudflare y dice "Active"?`)) return;
    try {
      const taken = await getDocs(query(collection(db, 'businesses'), where('customDomain', '==', domain)));
      if (taken.docs.some((d) => d.id !== b.id)) {
        setManualMsg({ ok: false, text: `${domain} ya está conectado a otra tienda.` });
        return;
      }
      await updateDoc(doc(db, 'businesses', b.id), { customDomain: domain, domainRequest: null });
      setDomains((prev) => prev.filter((x) => x.id !== b.id));
      setManualMsg({ ok: true, text: `Listo: ${b.name} ya usa ${domain}.` });
    } catch {
      setManualMsg({ ok: false, text: 'No se pudo conectar el dominio. Revisa las reglas de Firestore.' });
    }
  }

  async function savePayment(e: FormEvent) {
    e.preventDefault();
    setPayMsg(null);
    const badLink = Object.values(pay.links || {}).some((l) => l && !/^https:\/\//.test(l));
    if (badLink) {
      setPayMsg({ ok: false, text: 'Los enlaces de cobro deben empezar con https://' });
      return;
    }
    try {
      await setDoc(doc(db, 'config', 'pagos'), pay);
      setPayMsg({ ok: true, text: 'Guardado. Tus clientes ya ven estos datos al pagar.' });
    } catch {
      setPayMsg({ ok: false, text: 'No se pudo guardar. Revisa las reglas de Firestore.' });
    }
  }

  async function handleManualActivate(e: FormEvent) {
    e.preventDefault();
    setManualMsg(null);
    // Se puede pegar el enlace completo o solo la parte final.
    const cleanSlug = slug.trim().toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '').split('/').pop();
    if (!cleanSlug) return;
    try {
      const snap = await getDocs(query(collection(db, 'businesses'), where('slug', '==', cleanSlug)));
      if (snap.empty) {
        setManualMsg({ ok: false, text: 'No encontré ninguna tienda con ese enlace.' });
        return;
      }
      const target = snap.docs[0];
      const expiresAt = await grantPlan(target.data() as Business, manualPlan, Number(manualDays));
      setManualMsg({
        ok: true,
        text: `Listo: ${(target.data() as Business).name} ahora tiene el plan ${PLAN_FEATURES[manualPlan].label} hasta el ${new Date(
          expiresAt
        ).toLocaleDateString('es-MX')}.`,
      });
      setSlug('');
    } catch {
      setManualMsg({ ok: false, text: 'No se pudo activar el plan. Revisa las reglas de Firestore.' });
    }
  }

  if (authLoading || !business || checking) {
    return <div className="min-h-screen flex items-center justify-center text-black/50">Cargando...</div>;
  }

  return (
    <PanelLayout active="configuracion">

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8">
        {!isAdmin ? (
          <div className="bg-white rounded-xl border border-black/10 p-5">
            <h2 className="font-heading text-lg font-semibold mb-2">Panel de administrador</h2>
            <p className="text-sm text-black/60 mb-3">
              Esta cuenta todavía no es administradora. Para activarlo, en Firebase Console → Firestore, crea la
              colección <strong>admins</strong> y dentro un documento cuyo ID sea exactamente este código:
            </p>
            <input
              readOnly
              value={business.ownerId}
              onClick={(e) => (e.target as HTMLInputElement).select()}
              className="w-full px-3 py-2 border rounded-lg text-xs font-mono bg-black/[0.02]"
            />
            <p className="text-xs text-black/60 mt-3">
              El documento puede quedar sin campos (agrega uno cualquiera, por ejemplo <em>activo = true</em>).
              Después recarga esta página.
            </p>
            <Link to="/dashboard/configuracion" className="inline-block mt-4 text-xs text-bizly-green font-medium">
              ← Volver a Configuración
            </Link>
          </div>
        ) : (
          <div className="space-y-8">
            {manualMsg && (
              <p
                role="status"
                className={`text-sm rounded-xl p-4 ${manualMsg.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}
              >
                {manualMsg.text}
              </p>
            )}

            <section>
              <h2 className="font-heading text-lg font-semibold mb-1">Pagos por revisar</h2>
              <p className="text-xs text-black/60 mb-4">Confirma que el dinero te llegó antes de activar.</p>
              {requests.length === 0 ? (
                <p className="bg-white rounded-xl border border-black/10 p-5 text-sm text-black/50">No hay pagos pendientes.</p>
              ) : (
                <div className="space-y-2">
                  {requests.map((r) => (
                    <div key={r.businessId} className="bg-white rounded-xl border border-black/10 p-4">
                      <p className="font-semibold text-sm">{r.businessName}</p>
                      <p className="text-sm text-black/60 mt-0.5">
                        Plan {PLAN_FEATURES[r.plan].label}, {r.months} {r.months === 1 ? 'mes' : 'meses'}: $
                        {PLAN_FEATURES[r.plan].monthlyPrice * r.months} MXN
                      </p>
                      <p className="text-xs text-black/60 mt-0.5">
                        {new Date(r.createdAt).toLocaleString('es-MX')} · {window.location.host}/{r.businessId}
                      </p>
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => approveRequest(r)}
                          className="flex-1 py-2 rounded-full bg-bizly-green text-white text-sm font-semibold"
                        >
                          Ya me llegó, activar
                        </button>
                        <button
                          onClick={() => dismissRequest(r)}
                          className="px-4 py-2 rounded-full border border-black/10 text-sm text-black/60"
                        >
                          Quitar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {domains.length > 0 && (
              <section>
                <h2 className="font-heading text-lg font-semibold mb-1">Dominios por conectar</h2>
                <p className="text-sm text-black/60 mb-4">
                  En Cloudflare abre Workers & Pages, tu proyecto, Custom domains, y agrega el dominio. Cuando diga
                  "Active", conéctalo aquí.
                </p>
                <div className="space-y-2">
                  {domains.map((b) => (
                    <div key={b.id} className="bg-white rounded-xl border border-black/10 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold select-all">{b.domainRequest}</p>
                        <p className="text-sm text-black/60">
                          {b.name}, plan {PLAN_FEATURES[getEffectivePlan(b)].label}
                        </p>
                      </div>
                      <button
                        onClick={() => connectDomain(b)}
                        className="px-4 py-2 rounded-lg bg-bizly-green text-white text-sm font-semibold"
                      >
                        Ya está en Cloudflare, conectar
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section>
              <GrowthPanel />
            </section>

            <section>
              <h2 className="font-heading text-lg font-semibold mb-1">Mis datos para cobrar</h2>
              <p className="text-xs text-black/60 mb-4">Es lo que ve un cliente cuando elige un plan.</p>
              <form onSubmit={savePayment} className="bg-white rounded-xl border border-black/10 p-5 space-y-3">
                {(
                  [
                    ['whatsapp', 'WhatsApp para comprobantes (10 dígitos)'],
                    ['bank', 'Banco'],
                    ['holder', 'A nombre de'],
                    ['account', 'CLABE o número de tarjeta para depósito'],
                    ['siteHost', 'Dirección de Cloudflare de esta página (termina en .pages.dev)'],
                  ] as const
                ).map(([key, label]) => (
                  <label key={key} className="block text-xs font-medium text-black/60">
                    {label}
                    <input
                      value={pay[key] || ''}
                      onChange={(e) => setPay({ ...pay, [key]: e.target.value })}
                      autoComplete="off"
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm text-black"
                    />
                  </label>
                ))}
                <label className="block text-xs font-medium text-black/60">
                  Instrucciones (opcional, por ejemplo cómo depositar en OXXO)
                  <textarea
                    value={pay.instructions || ''}
                    onChange={(e) => setPay({ ...pay, instructions: e.target.value })}
                    rows={2}
                    className="w-full mt-1 px-3 py-2 border rounded-lg text-sm text-black"
                  />
                </label>
                {PAID_PLANS.map((p) => (
                  <label key={p} className="block text-xs font-medium text-black/60">
                    Enlace de cobro del plan {PLAN_FEATURES[p].label}, ${PLAN_FEATURES[p].monthlyPrice} (opcional)
                    <input
                      value={pay.links?.[p] || ''}
                      onChange={(e) => setPay({ ...pay, links: { ...pay.links, [p]: e.target.value.trim() } })}
                      placeholder="https://"
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm text-black"
                    />
                  </label>
                ))}
                {payMsg && <p className={`text-sm ${payMsg.ok ? 'text-bizly-green' : 'text-red-600'}`}>{payMsg.text}</p>}
                <button type="submit" className="w-full py-3 rounded-full bg-bizly-dark text-white font-semibold">
                  Guardar mis datos
                </button>
              </form>
            </section>

            <section>
              <h2 className="font-heading text-lg font-semibold mb-1">Códigos de acceso premium</h2>
              <p className="text-xs text-black/60 mb-4">
                Crea un código para que tú o tus amigos prueben un plan por tiempo limitado. Quien lo canjea lo hace
                desde Configuración → Plan.
              </p>

              <form onSubmit={handleCreate} className="bg-white rounded-xl border border-black/10 p-5 space-y-4">
                <div className="flex gap-2">
                  <input
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder="Código (ej. AMIGO15)"
                    className="flex-1 min-w-0 px-4 py-2 border rounded-lg uppercase focus:outline-none focus:ring-2 focus:ring-bizly-green"
                  />
                  <button
                    type="button"
                    onClick={() => setCode(randomCode())}
                    className="px-3 py-2 rounded-lg bg-black/5 text-xs font-semibold shrink-0"
                  >
                    Generar
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-medium text-black/50">Plan</label>
                    <select
                      value={plan}
                      onChange={(e) => setPlan(e.target.value as Business['plan'])}
                      className="w-full mt-1 px-3 py-2 border rounded-lg bg-white text-sm"
                    >
                      {GRANTABLE_PLANS.map((p) => (
                        <option key={p} value={p}>
                          {PLAN_FEATURES[p].label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-black/50">Días</label>
                    <input
                      type="number"
                      min="1"
                      value={days}
                      onChange={(e) => setDays(e.target.value)}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-black/50">Usos máx.</label>
                    <input
                      type="number"
                      min="1"
                      value={maxUses}
                      onChange={(e) => setMaxUses(e.target.value)}
                      className="w-full mt-1 px-3 py-2 border rounded-lg text-sm"
                    />
                  </div>
                </div>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Nota para ti (opcional, ej. 'para Karim')"
                  className="w-full px-4 py-2 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-bizly-green"
                />
                {error && <p className="text-sm text-red-600">{error}</p>}
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full py-3 rounded-full bg-bizly-green text-white font-semibold disabled:opacity-60"
                >
                  {saving ? 'Creando...' : 'Crear código'}
                </button>
              </form>

              <div className="space-y-2 mt-4">
                {codes.length === 0 ? (
                  <p className="text-xs text-black/60 text-center py-6">Todavía no has creado códigos.</p>
                ) : (
                  codes.map((c) => (
                    <div key={c.code} className="bg-white rounded-xl border border-black/10 p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-mono font-bold text-sm">{c.code}</p>
                          <span
                            className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                              c.active && c.usedCount < c.maxUses ? 'bg-green-100 text-green-700' : 'bg-black/5 text-black/60'
                            }`}
                          >
                            {!c.active ? 'Inactivo' : c.usedCount >= c.maxUses ? 'Agotado' : 'Activo'}
                          </span>
                        </div>
                        <p className="text-xs text-black/50 mt-1">
                          Plan {PLAN_FEATURES[c.plan].label} · {c.durationDays} días · usado {c.usedCount}/{c.maxUses}
                        </p>
                        {c.note && <p className="text-[11px] text-black/50 mt-0.5">{c.note}</p>}
                      </div>
                      <div className="flex items-center gap-3 shrink-0 text-xs">
                        <button onClick={() => toggleActive(c)} className="text-bizly-green font-medium">
                          {c.active ? 'Desactivar' : 'Activar'}
                        </button>
                        <button onClick={() => handleDelete(c)} className="text-red-500 font-medium">
                          Eliminar
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            <section>
              <h2 className="font-heading text-lg font-semibold mb-1">Activar plan manualmente</h2>
              <p className="text-xs text-black/60 mb-4">
                Para activar un plan sin aviso de pago. Pega el enlace de la tienda.
              </p>
              <form onSubmit={handleManualActivate} className="bg-white rounded-xl border border-black/10 p-5 space-y-4">
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="Enlace de la tienda"
                  className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                />
                <div className="grid grid-cols-2 gap-3">
                  <select
                    value={manualPlan}
                    onChange={(e) => setManualPlan(e.target.value as Business['plan'])}
                    className="px-3 py-2 border rounded-lg bg-white text-sm"
                  >
                    {GRANTABLE_PLANS.map((p) => (
                      <option key={p} value={p}>
                        {PLAN_FEATURES[p].label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={manualDays}
                    onChange={(e) => setManualDays(e.target.value)}
                    className="px-3 py-2 border rounded-lg bg-white text-sm"
                  >
                    <option value="15">15 días</option>
                    <option value="30">1 mes (30 días)</option>
                    <option value="90">3 meses</option>
                    <option value="365">1 año</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-3 rounded-full bg-bizly-dark text-white font-semibold">
                  Activar plan
                </button>
              </form>
            </section>
          </div>
        )}
      </main>
    </PanelLayout>
  );
}
