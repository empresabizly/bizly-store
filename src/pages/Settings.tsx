import { FormEvent, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { waNumber } from '../utils/whatsapp';
import { storeUrl, withoutProtocol } from '../config/site';
import { doc, updateDoc, getDoc, writeBatch, increment, arrayUnion } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useIsAdmin } from '../utils/admin';
import { useAuth } from '../context/AuthContext';
import { BUSINESS_CATEGORIES, AccessCode } from '../types';
import LogoUploader from '../components/LogoUploader';
import CoverUploader from '../components/CoverUploader';
import LockedFeature from '../components/LockedFeature';
import PanelLayout from '../components/PanelLayout';
import { getPlanFeatures, getEffectivePlan, PLAN_FEATURES, PLAN_ORDER, codeWouldHurt } from '../config/plans';

type SubTab = 'identidad' | 'diseno' | 'informacion' | 'plan';

const SUB_TABS: { key: SubTab; label: string }[] = [
  { key: 'identidad', label: 'Identidad' },
  { key: 'diseno', label: 'Diseño' },
  { key: 'informacion', label: 'Información' },
  { key: 'plan', label: 'Plan' },
];

export default function Settings() {
  const { business, refreshBusiness } = useAuth();
  const [params] = useSearchParams();
  const [subTab, setSubTab] = useState<SubTab>(params.get('tab') === 'plan' ? 'plan' : params.get('tab') === 'diseno' ? 'diseno' : 'identidad');

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [tagline, setTagline] = useState('');
  const [aboutText, setAboutText] = useState('');
  const [deliveryInfo, setDeliveryInfo] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [location, setLocation] = useState('');
  const [schedule, setSchedule] = useState('');
  const [instagram, setInstagram] = useState('');
  const [facebook, setFacebook] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!business) return;
    setName(business.name);
    setCategory(business.category);
    setDescription(business.description);
    setTagline(business.tagline || '');
    setAboutText(business.aboutText || '');
    setDeliveryInfo(business.deliveryInfo || '');
    setWhatsapp(business.whatsapp);
    setLocation(business.location || '');
    setSchedule(business.schedule || '');
    setInstagram(business.socialLinks?.instagram || '');
    setFacebook(business.socialLinks?.facebook || '');
  }, [business]);

  const [redeemInput, setRedeemInput] = useState('');
  const [redeemMsg, setRedeemMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [redeeming, setRedeeming] = useState(false);
  const isAdmin = useIsAdmin(business?.ownerId);

  async function handleRedeem() {
    if (!business) return;
    const code = redeemInput.trim().toUpperCase();
    if (!code) return;
    setRedeeming(true);
    setRedeemMsg(null);
    try {
      const codeRef = doc(db, 'accessCodes', code);
      const snap = await getDoc(codeRef);
      if (!snap.exists()) {
        setRedeemMsg({ ok: false, text: 'Ese código no existe.' });
      } else {
        const data = snap.data() as AccessCode;
        if (!data.active) {
          setRedeemMsg({ ok: false, text: 'Este código ya no está activo.' });
        } else if (data.usedCount >= data.maxUses) {
          setRedeemMsg({ ok: false, text: 'Este código ya alcanzó su límite de usos.' });
        } else if ((business.redeemedCodes || []).includes(code)) {
          setRedeemMsg({ ok: false, text: 'Ya canjeaste este código antes.' });
        } else if (codeWouldHurt(business, data.plan, data.durationDays)) {
          setRedeemMsg({
            ok: false,
            text: `Tu plan ${PLAN_FEATURES[business.plan].label} sigue vigente y con este código perderías tiempo. Guárdalo y canjéalo cuando termine.`,
          });
        } else {
          const expiresAt = Date.now() + data.durationDays * 24 * 60 * 60 * 1000;
          const batch = writeBatch(db);
          batch.update(codeRef, { usedCount: increment(1) });
          batch.update(doc(db, 'businesses', business.id), {
            plan: data.plan,
            planExpiresAt: expiresAt,
            redeemedCodes: arrayUnion(code),
            lastRedeemedCode: code,
          });
          await batch.commit();
          await refreshBusiness();
          setRedeemInput('');
          setRedeemMsg({
            ok: true,
            text: `¡Listo! Tienes el plan ${PLAN_FEATURES[data.plan].label} por ${data.durationDays} días.`,
          });
        }
      }
    } catch {
      setRedeemMsg({ ok: false, text: 'No se pudo canjear el código. Intenta de nuevo.' });
    }
    setRedeeming(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!business) return;
    setSaving(true);
    setSaved(false);
    await updateDoc(doc(db, 'businesses', business.id), {
      name,
      category,
      description,
      tagline,
      aboutText,
      deliveryInfo,
      whatsapp: waNumber(whatsapp),
      location,
      schedule,
      socialLinks: { instagram, facebook },
    });
    await refreshBusiness();
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  }

  if (!business) {
    return <div className="min-h-screen flex items-center justify-center text-black/60">Cargando...</div>;
  }

  return (
    <PanelLayout active="configuracion">

      <main className="max-w-3xl mx-auto px-4 sm:px-8 py-8">
        <h2 className="font-heading text-2xl font-bold mb-1">Configuración de tu tienda</h2>
        <p className="text-xs text-black/60 mb-5">
          Tu logo, tu diseño, tus datos y tu plan.
        </p>

        <div className="flex gap-2 mb-6 overflow-x-auto no-scrollbar">
          {SUB_TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setSubTab(t.key)}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-medium ${
                subTab === t.key ? 'bg-bizly-dark text-white' : 'bg-white text-black/50 border border-black/10'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* IDENTIDAD */}
        {subTab === 'identidad' && (
          <div className="space-y-6">
            <div className="bg-white rounded-xl border border-black/10 p-5">
              <h3 className="font-heading text-sm font-semibold mb-3">Logo</h3>
              <LogoUploader />
            </div>
            <div className="bg-white rounded-xl border border-black/10 p-5">
              <h3 className="font-heading text-sm font-semibold mb-1">Portada de tu tienda</h3>
              <p className="text-xs text-black/60 mb-3">Se muestra como banner arriba de tu catálogo público.</p>
              {getPlanFeatures(business).customCover ? (
                <CoverUploader />
              ) : (
                <LockedFeature
                  requiredPlanLabel={PLAN_FEATURES.basico.label}
                  message="Personaliza la portada de tu tienda desde el plan Básico."
                />
              )}
            </div>
          </div>
        )}

        {/* DISEÑO */}
        {subTab === 'diseno' && (
          <div className="space-y-4">
            <Link to="/dashboard/diseno" className="block bg-white rounded-xl border border-black/10 p-5 hover:border-black/30">
              <span className="block font-heading font-semibold">Diseño de tu tienda</span>
              <span className="block text-sm text-black/60 mt-1">Plantilla, color, textos de portada y estilos listos.</span>
            </Link>
            <Link to="/dashboard/diseno/studio" className="block bg-bizly-dark text-white rounded-xl p-5">
              <span className="block font-heading text-lg font-bold">BIZLY STUDIO</span>
              <span className="block text-sm text-white/75 mt-1">
                Editor visual: cambia la estructura completa, sección por sección.{' '}
                {getPlanFeatures(business).designLevel < 3 && `Puedes probarlo; para publicar se necesita el plan ${PLAN_FEATURES.negocio.label}.`}
              </span>
            </Link>
          </div>
        )}

        {/* INFORMACIÓN */}
        {subTab === 'informacion' && (
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-black/10 p-5 space-y-4">
            <div>
              <label className="text-sm font-medium">Nombre del negocio</label>
              <input
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
              <p className="text-xs text-black/50 mt-1">
                Tu enlace sigue siendo {withoutProtocol(storeUrl(business))} (no cambia aunque edites el nombre).
              </p>
            </div>

            <div>
              <label className="text-sm font-medium">Categoría</label>
              <select
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green bg-white"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {BUSINESS_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-black/50 mt-1">
                Define qué estilo de tienda pública se usa automáticamente (menú, boutique, catálogo técnico, etc.).
              </p>
            </div>

            <div>
              <label className="text-sm font-medium">Eslogan (opcional)</label>
              <input
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="Ej. Sabor que enamora"
                maxLength={60}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Descripción</label>
              <textarea
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Sobre nosotros (opcional)</label>
              <textarea
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                rows={4}
                value={aboutText}
                onChange={(e) => setAboutText(e.target.value)}
                placeholder="Cuenta la historia de tu negocio — se muestra en una sección aparte de tu tienda pública."
              />
            </div>

            <div>
              <label className="text-sm font-medium">Información de entrega (opcional)</label>
              <input
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                value={deliveryInfo}
                onChange={(e) => setDeliveryInfo(e.target.value)}
                placeholder="Ej. Envío a domicilio en pedidos mayores a $500"
              />
            </div>

            <div>
              <label className="text-sm font-medium">WhatsApp (10 dígitos)</label>
              <input
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Ubicación</label>
              <input
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Horario de atención (opcional)</label>
              <input
                className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                value={schedule}
                onChange={(e) => setSchedule(e.target.value)}
                placeholder="Ej. Lun-Sáb 9am-8pm"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium">Instagram (opcional)</label>
                <input
                  className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                  value={instagram}
                  onChange={(e) => setInstagram(e.target.value)}
                  placeholder="@tu_negocio"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Facebook (opcional)</label>
                <input
                  className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
                  value={facebook}
                  onChange={(e) => setFacebook(e.target.value)}
                  placeholder="URL de tu página"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-full bg-bizly-green text-white font-semibold disabled:opacity-60"
            >
              {saving ? 'Guardando...' : saved ? 'Guardado' : 'Guardar cambios'}
            </button>
          </form>
        )}

        {/* PLAN */}
        {subTab === 'plan' && (
          <div className="bg-white rounded-xl border border-black/10 p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <p className="font-semibold">{PLAN_FEATURES[getEffectivePlan(business)].label}</p>
                <p className="text-xs text-black/60">{PLAN_FEATURES[getEffectivePlan(business)].price}</p>
                {business.planExpiresAt && business.planExpiresAt > Date.now() && (
                  <p className="text-xs text-bizly-green font-medium mt-1">
                    Vence el {new Date(business.planExpiresAt).toLocaleDateString('es-MX')}
                  </p>
                )}
                {business.planExpiresAt && business.planExpiresAt <= Date.now() && (
                  <p className="text-xs text-red-500 font-medium mt-1">
                    Tu plan venció el {new Date(business.planExpiresAt).toLocaleDateString('es-MX')}
                  </p>
                )}
              </div>
            </div>
            <div className="space-y-2 text-sm">
              {PLAN_ORDER.map((p) => (
                <div
                  key={p}
                  className={`flex items-center justify-between px-3 py-2 rounded-lg ${
                    p === getEffectivePlan(business) ? 'bg-bizly-green/10 border border-bizly-green' : 'bg-black/[0.02]'
                  }`}
                >
                  <span className={p === getEffectivePlan(business) ? 'font-semibold' : ''}>{PLAN_FEATURES[p].label}</span>
                  <span className="text-xs text-black/60">{PLAN_FEATURES[p].price}</span>
                </div>
              ))}
            </div>

            <Link
              to="/dashboard/plan"
              className="block mt-4 text-center py-3 rounded-full bg-bizly-green text-white text-sm font-semibold"
            >
              Cambiar o renovar plan
            </Link>

            <div className="border-t mt-5 pt-5">
              <p className="text-sm font-semibold mb-1">¿Tienes un código de acceso?</p>
              <p className="text-xs text-black/60 mb-3">
                Canjéalo para probar un plan premium por tiempo limitado.
              </p>
              <div className="flex gap-2">
                <input
                  value={redeemInput}
                  onChange={(e) => setRedeemInput(e.target.value)}
                  placeholder="Ej. AMIGO15"
                  className="flex-1 min-w-0 px-3 py-2 border rounded-lg text-sm uppercase focus:outline-none focus:ring-2 focus:ring-bizly-green"
                />
                <button
                  type="button"
                  onClick={handleRedeem}
                  disabled={redeeming || !redeemInput.trim()}
                  className="px-4 py-2 rounded-lg bg-bizly-dark text-white text-xs font-semibold disabled:opacity-50 shrink-0"
                >
                  {redeeming ? '...' : 'Canjear'}
                </button>
              </div>
              {redeemMsg && (
                <p className={`text-xs mt-2 ${redeemMsg.ok ? 'text-bizly-green' : 'text-red-600'}`}>{redeemMsg.text}</p>
              )}
            </div>

            {isAdmin && (
              <Link
                to="/dashboard/admin"
                className="block mt-4 text-center py-2.5 rounded-full bg-black/5 text-xs font-semibold"
              >
                Panel de administrador
              </Link>
            )}
          </div>
        )}
      </main>
    </PanelLayout>
  );
}
