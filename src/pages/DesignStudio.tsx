import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import PanelLayout from '../components/PanelLayout';
import ImageUploader from '../components/ImageUploader';
import CoverUploader from '../components/CoverUploader';
import PublishedDialog from '../components/PublishedDialog';
import TrialOffer from '../components/TrialOffer';
import { StoreDesign } from '../types';
import { PLAN_FEATURES, getPlanFeatures } from '../config/plans';
import {
  BACKGROUNDS,
  BUTTONS,
  DesignLevel,
  FONTS,
  HEADERS,
  LEVEL_PLAN,
  LOOKS,
  Look,
  MAX_FAQ,
  MAX_GALLERY,
  PHOTOS,
  backgroundColor,
  readableAccent,
  requiredLevel,
  textOn,
} from '../config/design';
import { fontFamily, loadFonts } from '../config/fonts';
import { ENGINE_RECIPES } from '../config/recipes';
import { ALL_ENGINES, EngineKey, SECTION_DEFS, THEMES, ThemeKey, getSectionOrder, getStoreEngine } from '../config/storeTemplates';
import { storePath } from '../config/site';
import { extractDominantColor } from '../utils/extractDominantColor';
import { fingerprint } from '../utils/fingerprint';
import { deleteCloudinaryImage } from '../cloudinary/deleteImage';

interface Draft {
  tagline: string;
  description: string;
  primaryColor: string;
  templateEngine: EngineKey | '';
  theme: ThemeKey;
  sectionOrder: string[];
  hiddenSections: string[];
  design: StoreDesign;
}

/** Firestore no acepta undefined: se quitan los campos vacíos antes de guardar. */
function clean<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

/** Imágenes de Cloudinary que usa un diseño, para borrar las que ya no se usan. */
function imageIds(d?: StoreDesign): string[] {
  return [d?.banner?.imageId, ...(d?.gallery || []).map((g) => g.id)].filter((x): x is string => !!x);
}

export default function DesignStudio() {
  const { business, loading, refreshBusiness } = useAuth();
  const navigate = useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [device, setDevice] = useState<'celular' | 'computadora'>('celular');
  const [view, setView] = useState<'editar' | 'ver'>('editar');
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [askUpgrade, setAskUpgrade] = useState(false);
  const [published, setPublished] = useState(false);
  const [colorError, setColorError] = useState('');

  useEffect(() => {
    if (!loading && !business) navigate('/onboarding', { replace: true });
  }, [loading, business, navigate]);

  const saved = useMemo<Draft | null>(
    () =>
      business && {
        tagline: business.tagline || '',
        description: business.description || '',
        primaryColor: business.primaryColor || '#2E8B00',
        templateEngine: business.templateEngine || '',
        theme: business.theme || 'minimalista',
        sectionOrder: getSectionOrder(business),
        hiddenSections: business.hiddenSections || [],
        design: business.design || {},
      },
    [business]
  );

  // Solo al entrar: subir la portada refresca el negocio y no debe borrar lo que
  // la persona lleva editado sin guardar.
  useEffect(() => {
    setDraft((d) => d || saved);
  }, [saved]);

  // Las muestras de letra necesitan sus tipografías.
  useEffect(() => {
    loadFonts(Object.values(FONTS).map((f) => f.heading));
  }, []);

  function sendDraft() {
    if (!draft || !business) return;
    frame.current?.contentWindow?.postMessage(
      {
        type: 'bizly-design',
        // studio: null para ver aquí el diseño normal, aunque la tienda use BIZLY STUDIO.
        draft: { ...draft, templateEngine: draft.templateEngine || undefined, coverUrl: business.coverUrl, studio: null },
      },
      window.location.origin
    );
  }

  useEffect(() => {
    sendDraft();
    function onReady(e: MessageEvent) {
      if (e.origin === window.location.origin && e.data?.type === 'bizly-preview-ready') sendDraft();
    }
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, business?.coverUrl]);

  if (!business || !draft || !saved) {
    return <div className="min-h-screen flex items-center justify-center text-black/40">Cargando...</div>;
  }

  const level = getPlanFeatures(business).designLevel;
  const needed = requiredLevel(draft.design, draft.theme);
  const neededPlan = PLAN_FEATURES[LEVEL_PLAN[needed]];
  const dirty = fingerprint(draft) !== fingerprint(saved);
  // Con un plan vencido se puede seguir cambiando lo gratis: el diseño de paga ya
  // guardado se queda como está (la tienda no lo muestra hasta que renueve).
  const premiumChanged =
    fingerprint([draft.design, draft.theme]) !== fingerprint([saved.design, saved.theme]);
  const blocked = needed > level && premiumChanged;
  const { design } = draft;

  function patch(p: Partial<Draft>) {
    setDraft((d) => d && { ...d, ...p });
    setStatus('idle');
  }
  function patchDesign(p: Partial<StoreDesign>) {
    setDraft((d) => d && { ...d, design: { ...d.design, ...p } });
    setStatus('idle');
  }
  function applyLook(l: Look) {
    setDraft((d) => d && { ...d, primaryColor: l.color, theme: l.theme, design: { ...d.design, ...l.design } });
    setStatus('idle');
  }

  function isLook(l: Look) {
    return (
      draft!.theme === l.theme &&
      (Object.keys(l.design) as (keyof Look['design'])[]).every((k) => design[k] === l.design[k])
    );
  }

  async function save() {
    if (!business || !draft) return;
    if (blocked) {
      setAskUpgrade(true);
      return;
    }
    setStatus('saving');
    const next: StoreDesign = clean({
      ...draft.design,
      announcement: draft.design.announcement?.trim() || undefined,
      gallery: draft.design.gallery?.length ? draft.design.gallery : undefined,
      faq: draft.design.faq?.filter((f) => f.q.trim() && f.a.trim()),
    });
    if (!next.faq?.length) delete next.faq;
    const before = imageIds(business.design);
    try {
      await updateDoc(doc(db, 'businesses', business.id), {
        tagline: draft.tagline.trim(),
        description: draft.description.trim(),
        primaryColor: draft.primaryColor,
        templateEngine: draft.templateEngine || null,
        theme: draft.theme,
        sectionOrder: draft.sectionOrder,
        hiddenSections: draft.hiddenSections,
        design: next,
      });
      const after = imageIds(next);
      before.filter((id) => !after.includes(id)).forEach((id) => deleteCloudinaryImage(id));
      setDraft({ ...draft, design: next });
      setStatus('saved');
      if (!usesStudio) setPublished(true);
    } catch {
      setStatus('error');
      return;
    }
    await refreshBusiness().catch(() => {});
  }

  function moveSection(i: number, dir: -1 | 1) {
    const next = [...draft!.sectionOrder];
    const j = i + dir;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    patch({ sectionOrder: next });
  }

  async function colorFromLogo() {
    setColorError('');
    try {
      patch({ primaryColor: await extractDominantColor(business!.logoUrl!) });
    } catch {
      setColorError('No se pudo leer el color del logo. Elige uno a mano.');
    }
  }

  const engineStyle = ENGINE_RECIPES[getStoreEngine({ ...business, templateEngine: draft.templateEngine || undefined }).key].style;
  const usesStudio = level >= 3 && !!business.studio?.active;
  const banner = design.banner || {};
  const gallery = design.gallery || [];
  const faq = design.faq || [];

  return (
    <PanelLayout active="diseno">

      <div className="lg:hidden sticky top-16 z-10 bg-[#F5F5F4] px-4 py-3 flex gap-2">
        {(['editar', 'ver'] as const).map((v) => (
          <button
            key={v}
            onClick={() => setView(v)}
            className={`flex-1 py-2 rounded-full text-sm font-semibold ${
              view === v ? 'bg-bizly-dark text-white' : 'bg-white text-black/60'
            }`}
          >
            {v === 'editar' ? 'Editar' : 'Ver cómo queda'}
          </button>
        ))}
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-8 lg:pt-8 pb-28 lg:grid lg:grid-cols-[minmax(0,1fr)_440px] gap-8">
        <div className={`space-y-4 ${view === 'ver' ? 'hidden lg:block' : ''}`}>
          <div className="pt-2 lg:pt-0">
            <h2 className="font-heading text-2xl font-bold">Diseña tu tienda</h2>
            <p className="text-sm text-black/60 mt-1">
              Prueba todo lo que quieras: tus clientes no ven nada hasta que lo publiques.
            </p>
          </div>

          <Link to="/dashboard/diseno/studio" className="block bg-bizly-dark text-white rounded-xl overflow-hidden">
            <span className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6">
              <span>
                <span className="block font-heading text-xl font-bold tracking-tight">BIZLY STUDIO</span>
                <span className="block text-sm text-white/75 mt-1 max-w-sm">
                  {usesStudio
                    ? 'Tu tienda usa el diseño que hiciste en Studio. Lo que cambies en esta página no se verá mientras Studio esté encendido.'
                    : 'Tu tienda. Tu identidad. Tu diseño. Arma tu página sección por sección.'}
                </span>
              </span>
              <span className="shrink-0 self-start px-5 py-2.5 rounded-lg bg-white text-bizly-dark text-sm font-semibold">
                {usesStudio ? 'Seguir editando' : level >= 3 ? 'Abrir Studio' : 'Probar Studio'}
              </span>
            </span>
          </Link>

          <Panel title="Diseños listos" hint="Elige uno y queda completo. Después cambias lo que quieras." min={2} level={level} open>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {LOOKS.map((l) => (
                <LookCard key={l.key} look={l} selected={isLook(l)} onClick={() => applyLook(l)} />
              ))}
            </div>
          </Panel>

          <Panel title="Texto de portada" hint="Es lo primero que lee quien entra a tu tienda." min={0} level={level} open>
            <input
              aria-label="Frase principal"
              value={draft.tagline}
              onChange={(e) => patch({ tagline: e.target.value })}
              maxLength={60}
              placeholder="Frase principal, ej. Aromas que se quedan contigo"
              className={inputClass}
            />
            <textarea
              aria-label="Descripción corta"
              value={draft.description}
              onChange={(e) => patch({ description: e.target.value })}
              maxLength={200}
              rows={2}
              placeholder="Qué vendes, en una o dos líneas"
              className={`${inputClass} mt-2`}
            />
          </Panel>

          <Panel title="Color y plantilla" min={0} level={level} open>
            <div className="flex items-center gap-3">
              <input
                type="color"
                aria-label="Color de tu marca"
                value={draft.primaryColor}
                onChange={(e) => patch({ primaryColor: e.target.value })}
                className="w-14 h-11 rounded-lg border cursor-pointer"
              />
              <div className="text-sm">
                <p className="font-medium">Color de tu marca</p>
                {business.logoUrl && (
                  <button onClick={colorFromLogo} className="text-xs text-bizly-green font-semibold">
                    Tomarlo de mi logo
                  </button>
                )}
                {colorError && <p className="text-xs text-red-600">{colorError}</p>}
              </div>
            </div>
            <Label>Plantilla de tu tienda</Label>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(ALL_ENGINES).map((e) => (
                <button
                  key={e.key}
                  onClick={() => patch({ templateEngine: e.key })}
                  className={optionClass(draft.templateEngine === e.key)}
                >
                  <img src={`/plantillas/${e.key}.webp`} alt="" width={468} height={912} loading="lazy" className="block w-full aspect-[4/5] object-cover object-top rounded-md" />
                  <span className="block text-sm font-semibold mt-2.5">{e.engineName}</span>
                  <span className="block text-xs text-black/60 mt-0.5">{e.hint}</span>
                </button>
              ))}
            </div>
            <button
              onClick={() => patch({ templateEngine: '' })}
              className={`mt-2 w-full text-sm font-medium ${optionClass(!draft.templateEngine)}`}
            >
              Automática, según lo que vendes
            </button>
          </Panel>

          <Panel title="Orden de las secciones" min={0} level={level}>
            <div className="space-y-2">
              {draft.sectionOrder.map((key, i) => {
                const def = SECTION_DEFS.find((s) => s.key === key);
                if (!def) return null;
                const hidden = draft.hiddenSections.includes(key);
                return (
                  <div key={key} className="flex items-center gap-2 border border-black/10 rounded-lg px-3 py-2">
                    <span className={`flex-1 text-sm ${hidden ? 'text-black/40 line-through' : 'font-medium'}`}>{def.label}</span>
                    {def.canHide && (
                      <button
                        onClick={() =>
                          patch({
                            hiddenSections: hidden
                              ? draft.hiddenSections.filter((k) => k !== key)
                              : [...draft.hiddenSections, key],
                          })
                        }
                        className="text-xs font-semibold text-bizly-green px-2 py-1"
                      >
                        {hidden ? 'Mostrar' : 'Ocultar'}
                      </button>
                    )}
                    <button aria-label={`Subir ${def.label}`} onClick={() => moveSection(i, -1)} disabled={i === 0} className={arrowClass}>
                      ↑
                    </button>
                    <button
                      aria-label={`Bajar ${def.label}`}
                      onClick={() => moveSection(i, 1)}
                      disabled={i === draft.sectionOrder.length - 1}
                      className={arrowClass}
                    >
                      ↓
                    </button>
                  </div>
                );
              })}
            </div>
          </Panel>

          <Panel title="Avisos, botones y fotos" min={1} level={level}>
            <Label first>Aviso arriba de tu tienda</Label>
            <input
              value={design.announcement || ''}
              onChange={(e) => patchDesign({ announcement: e.target.value })}
              maxLength={90}
              placeholder="Ej. Hoy hacemos entregas hasta las 8 pm"
              className={inputClass}
            />
            <Label>Botones</Label>
            <Choices options={BUTTONS} value={design.buttons} onChange={(buttons) => patchDesign({ buttons })} auto />
            <Label>Forma de las fotos</Label>
            <Choices options={PHOTOS} value={design.photo} onChange={(photo) => patchDesign({ photo })} auto />
            <Label>Foto de portada</Label>
            {getPlanFeatures(business).customCover ? (
              <CoverUploader />
            ) : (
              <p className="text-sm text-black/50">Se incluye desde el plan {PLAN_FEATURES.basico.label}.</p>
            )}
          </Panel>

          <Panel title="Letra, fondo y encabezado" min={2} level={level}>
            <Label first>Tipo de letra</Label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <button onClick={() => patchDesign({ font: undefined })} className={optionClass(!design.font)}>
                <span className="block text-lg leading-tight truncate" style={{ fontFamily: fontFamily(engineStyle.headingFont) }}>
                  {business.name}
                </span>
                <span className="text-xs text-black/50">La de tu plantilla</span>
              </button>
              {(Object.keys(FONTS) as (keyof typeof FONTS)[]).map((k) => (
                <button key={k} onClick={() => patchDesign({ font: k })} className={optionClass(design.font === k)}>
                  <span className="block text-lg leading-tight truncate" style={{ fontFamily: fontFamily(FONTS[k].heading) }}>
                    {business.name}
                  </span>
                  <span className="text-xs text-black/50">{FONTS[k].label}</span>
                </button>
              ))}
            </div>
            <Label>Fondo</Label>
            <div className="flex flex-wrap gap-2">
              <Swatch
                label="Plantilla"
                color={engineStyle.background}
                selected={!design.background}
                onClick={() => patchDesign({ background: undefined })}
              />
              {(Object.keys(BACKGROUNDS) as (keyof typeof BACKGROUNDS)[]).map((k) => (
                <Swatch
                  key={k}
                  label={BACKGROUNDS[k].label}
                  color={BACKGROUNDS[k].color}
                  selected={design.background === k}
                  onClick={() => patchDesign({ background: k })}
                />
              ))}
            </div>
            <Label>Encabezado</Label>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => patchDesign({ header: undefined })} className={optionClass(!design.header)}>
                <span className="block text-sm font-semibold">El de tu plantilla</span>
                <span className="text-xs text-black/50">La portada propia de tu giro</span>
              </button>
              {(Object.keys(HEADERS) as (keyof typeof HEADERS)[]).map((k) => (
                <button key={k} onClick={() => patchDesign({ header: k })} className={optionClass(design.header === k)}>
                  <span className="block text-sm font-semibold">{HEADERS[k].label}</span>
                  <span className="text-xs text-black/50">{HEADERS[k].hint}</span>
                </button>
              ))}
            </div>
            <Label>Acabado</Label>
            <Choices options={THEMES} value={draft.theme} onChange={(theme) => patch({ theme: theme || 'minimalista' })} />
          </Panel>

          <Panel title="Banner de promoción" min={2} level={level}>
            <input
              value={banner.title || ''}
              onChange={(e) => patchDesign({ banner: { ...banner, title: e.target.value } })}
              maxLength={50}
              placeholder="Título, ej. Colección de verano"
              className={inputClass}
            />
            <input
              value={banner.text || ''}
              onChange={(e) => patchDesign({ banner: { ...banner, text: e.target.value } })}
              maxLength={120}
              placeholder="Texto corto (opcional)"
              className={`${inputClass} mt-2`}
            />
            <input
              value={banner.button || ''}
              onChange={(e) => patchDesign({ banner: { ...banner, button: e.target.value } })}
              maxLength={24}
              placeholder="Botón, ej. Ver productos (opcional)"
              className={`${inputClass} mt-2 mb-4`}
            />
            <ImageUploader
              kind="covers"
              currentImageUrl={banner.imageUrl}
              label="Subir foto"
              onUploaded={(r) => patchDesign({ banner: { ...banner, imageUrl: r.url, imageId: r.cloudinaryId } })}
              onRemoved={() => patchDesign({ banner: { ...banner, imageUrl: undefined, imageId: undefined } })}
            />
          </Panel>

          <Panel title="Galería, preguntas y fondo a tu gusto" min={3} level={level}>
            <Label first>Galería de tu negocio (hasta {MAX_GALLERY} fotos)</Label>
            {gallery.length > 0 && (
              <div className="grid grid-cols-3 gap-2 mb-3">
                {gallery.map((g) => (
                  <div key={g.id} className="relative">
                    <img src={g.url} alt="" className="w-full aspect-square object-cover rounded-lg" />
                    <button
                      aria-label="Quitar foto"
                      onClick={() => patchDesign({ gallery: gallery.filter((x) => x.id !== g.id) })}
                      className="absolute top-1 right-1 w-7 h-7 rounded-full bg-white shadow text-sm"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
            {gallery.length < MAX_GALLERY && (
              <ImageUploader
                key={gallery.length}
                kind="covers"
                label="Agregar foto"
                onUploaded={(r) => patchDesign({ gallery: [...gallery, { url: r.url, id: r.cloudinaryId }] })}
              />
            )}

            <Label>Preguntas frecuentes</Label>
            <div className="space-y-3">
              {faq.map((f, i) => {
                const set = (p: Partial<typeof f>) => patchDesign({ faq: faq.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                return (
                  <div key={i} className="border border-black/10 rounded-lg p-3 space-y-2">
                    <input value={f.q} onChange={(e) => set({ q: e.target.value })} maxLength={100} placeholder="Pregunta, ej. ¿Hacen envíos?" className={inputClass} />
                    <textarea value={f.a} onChange={(e) => set({ a: e.target.value })} maxLength={400} rows={2} placeholder="Tu respuesta" className={inputClass} />
                    <button onClick={() => patchDesign({ faq: faq.filter((_, j) => j !== i) })} className="text-xs text-red-600 font-semibold">
                      Quitar
                    </button>
                  </div>
                );
              })}
              {faq.length < MAX_FAQ && (
                <button onClick={() => patchDesign({ faq: [...faq, { q: '', a: '' }] })} className="text-sm font-semibold text-bizly-green">
                  + Agregar pregunta
                </button>
              )}
            </div>

            <Label>Fondo con tu propio color</Label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                aria-label="Color de fondo propio"
                value={design.customBackground || '#FFFFFF'}
                onChange={(e) => patchDesign({ background: 'propio', customBackground: e.target.value })}
                className="w-14 h-11 rounded-lg border cursor-pointer"
              />
              {design.background === 'propio' && (
                <button
                  onClick={() => patchDesign({ background: undefined, customBackground: undefined })}
                  className="text-xs font-semibold text-black/60"
                >
                  Volver al fondo normal
                </button>
              )}
            </div>
          </Panel>
        </div>

        <div className={view === 'editar' ? 'hidden lg:block' : ''}>
          <div className="lg:sticky lg:top-24">
            <div className="flex justify-center gap-1 mb-3">
              {(['celular', 'computadora'] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setDevice(d)}
                  aria-pressed={device === d}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium capitalize ${device === d ? 'bg-black/10' : 'text-black/60'}`}
                >
                  {d}
                </button>
              ))}
            </div>
            <PreviewFrame device={device}>
              <iframe
                ref={frame}
                title="Vista previa de tu tienda"
                src={`${storePath(business.slug)}?preview=1`}
                className="block w-full h-full bg-white"
              />
            </PreviewFrame>
          </div>
        </div>
      </main>

      <div className="fixed bottom-0 inset-x-0 lg:left-64 z-[15] bg-white border-t">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <p className="text-xs sm:text-sm text-black/60" role="status">
            {status === 'error'
              ? 'No se pudo publicar. Revisa tu internet e intenta de nuevo.'
              : status === 'saved' && !dirty
              ? usesStudio
                ? 'Guardado. Tu tienda sigue mostrando el diseño de Studio.'
                : 'Listo, tus clientes ya lo ven.'
              : blocked
              ? `Este diseño es del plan ${neededPlan.label}.`
              : dirty
              ? 'Tienes cambios sin publicar.'
              : needed > level
              ? `Tienes un diseño guardado del plan ${neededPlan.label}. Renueva para mostrarlo.`
              : 'Tu tienda está al día.'}
          </p>
          <button
            onClick={save}
            disabled={status === 'saving' || !dirty}
            className="shrink-0 px-6 py-3 rounded-full bg-bizly-green text-white text-sm font-semibold disabled:opacity-50"
          >
            {status === 'saving' ? 'Publicando...' : 'Publicar diseño'}
          </button>
        </div>
      </div>

      {published && <PublishedDialog business={business} onClose={() => setPublished(false)} />}

      {askUpgrade && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setAskUpgrade(false)} />
          <div role="dialog" aria-modal="true" className="relative bg-white rounded-2xl p-6 w-full max-w-sm">
            <h3 className="font-heading text-lg font-bold">Este diseño es del plan {neededPlan.label}</h3>
            <p className="text-sm text-black/60 mt-2">
              Cuesta ${neededPlan.monthlyPrice} MXN al mes. Lo que llevas hecho no se pierde mientras sigas en esta página.
            </p>
            <div className="mt-5 space-y-2">
              {needed <= 1 && <TrialOffer onStarted={() => setAskUpgrade(false)} className="sm:block mb-3 [&>div]:sm:mt-4 [&>div]:sm:w-auto" />}
              <Link
                to="/dashboard/plan"
                target="_blank"
                className="block w-full py-3 rounded-full bg-bizly-dark text-white text-sm font-semibold text-center"
              >
                Ver planes
              </Link>
              <button onClick={() => setAskUpgrade(false)} className="w-full py-2 text-sm text-black/60 font-medium">
                Seguir probando
              </button>
            </div>
          </div>
        </div>
      )}
    </PanelLayout>
  );
}

/**
 * Marco de la vista previa. En "computadora" la tienda se dibuja a 1280 px de
 * ancho y se reduce para que quepa, así se ve el acomodo real de pantalla grande.
 */
function PreviewFrame({ device, children }: { device: 'celular' | 'computadora'; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(400);
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([e]) => e.contentRect.width && setWidth(e.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  const desktop = device === 'computadora';
  const scale = desktop ? width / 1280 : 1;
  return (
    <div
      className={`mx-auto overflow-hidden border-bizly-dark bg-bizly-dark ${
        desktop ? 'rounded-lg border-4' : 'max-w-[400px] rounded-[2rem] border-8'
      }`}
    >
      <div
        ref={box}
        className={`overflow-hidden ${desktop ? '' : 'rounded-[1.4rem] h-[66vh] min-h-[480px]'}`}
        style={desktop ? { height: 1500 * scale } : undefined}
      >
        <div
          style={
            desktop
              ? { width: 1280, height: 1500, transform: `scale(${scale})`, transformOrigin: 'top left' }
              : { width: '100%', height: '100%' }
          }
        >
          {children}
        </div>
      </div>
    </div>
  );
}

const inputClass =
  'w-full px-3 py-2.5 border border-black/15 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-bizly-green';
const arrowClass = 'w-8 h-8 rounded-lg bg-black/5 text-sm disabled:opacity-30';

function optionClass(selected: boolean) {
  return `text-left p-3 rounded-lg border-2 transition ${selected ? 'border-bizly-green bg-bizly-green/5' : 'border-black/10 bg-white'}`;
}

function Label({ children, first }: { children: ReactNode; first?: boolean }) {
  return <p className={`text-sm font-medium mb-2 ${first ? '' : 'mt-5'}`}>{children}</p>;
}

function Panel({
  title,
  hint,
  min,
  level,
  open,
  children,
}: {
  title: string;
  hint?: string;
  min: DesignLevel;
  level: DesignLevel;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details open={open} className="bg-white rounded-xl shadow-sm group">
      <summary className="cursor-pointer list-none p-5 flex items-center justify-between gap-3">
        <span className="font-heading font-semibold">{title}</span>
        <span className="flex items-center gap-3 shrink-0">
          {level < min && (
            <span className="text-xs font-semibold bg-amber-100 text-amber-900 px-2.5 py-1 rounded-full">
              Plan {PLAN_FEATURES[LEVEL_PLAN[min]].label}
            </span>
          )}
          <span className="text-black/40 transition group-open:rotate-180">▾</span>
        </span>
      </summary>
      <div className="px-5 pb-5">
        {hint && <p className="text-sm text-black/60 -mt-2 mb-4">{hint}</p>}
        {children}
      </div>
    </details>
  );
}

function Choices<K extends string>({
  options,
  value,
  onChange,
  auto,
}: {
  options: Record<K, { label: string }>;
  value?: K;
  onChange: (v: K | undefined) => void;
  auto?: boolean;
}) {
  const chip = (selected: boolean) =>
    `px-4 py-2 rounded-lg border-2 text-sm font-medium ${selected ? 'border-bizly-green bg-bizly-green/5' : 'border-black/10'}`;
  return (
    <div className="flex flex-wrap gap-2">
      {auto && (
        <button onClick={() => onChange(undefined)} className={chip(!value)}>
          Automático
        </button>
      )}
      {(Object.keys(options) as K[]).map((k) => (
        <button key={k} onClick={() => onChange(k)} className={chip(value === k)}>
          {options[k].label}
        </button>
      ))}
    </div>
  );
}

function Swatch({ label, color, selected, onClick }: { label: string; color: string; selected: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-16 text-center">
      <span
        className={`block h-12 rounded-lg border-2 ${selected ? 'border-bizly-green' : 'border-black/10'}`}
        style={{ backgroundColor: color }}
      />
      <span className={`text-xs ${selected ? 'font-semibold' : 'text-black/60'}`}>{label}</span>
    </button>
  );
}

/** Miniatura hecha con la letra, el fondo y el botón reales de cada diseño. */
function LookCard({ look, selected, onClick }: { look: Look; selected: boolean; onClick: () => void }) {
  const bg = backgroundColor(look.design)!;
  return (
    <button onClick={onClick} className="text-left self-start">
      <span
        className={`flex flex-col justify-between h-32 p-3 rounded-lg border-2 ${selected ? 'border-bizly-green' : 'border-black/10'}`}
        style={{ backgroundColor: bg }}
      >
        <span
          className="text-xl font-bold leading-none"
          style={{ fontFamily: fontFamily(FONTS[look.design.font!].heading), color: readableAccent(look.color, bg) }}
        >
          {look.label}
        </span>
        <span
          className={`self-start px-3 py-1 text-[11px] font-semibold ${BUTTONS[look.design.buttons!].className}`}
          style={{ backgroundColor: look.color, color: textOn(look.color) }}
        >
          Comprar
        </span>
      </span>
      <span className="block text-xs text-black/60 mt-1.5">{look.idealFor}</span>
    </button>
  );
}
