import { FormEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import QuickProduct from '../components/QuickProduct';
import LogoUploader from '../components/LogoUploader';
import ShareStoreCard from '../components/ShareStoreCard';
import { InstallCard } from '../components/InstallApp';
import { slugProblem, slugify, storePath } from '../config/site';
import { ALL_ENGINES, EngineKey, getStoreEngine } from '../config/storeTemplates';
import { useAuth } from '../context/AuthContext';
import { loadProducts } from '../data/catalog';
import { findDemo } from '../demos/data';
import { db } from '../firebase/config';
import { track } from '../growth/metrics';
import { saveReferral } from '../growth/referrals';
import { clearStart, readStart } from '../growth/start';
import { BUSINESS_CATEGORIES, Business, Product } from '../types';
import { waNumber } from '../utils/whatsapp';

const STEPS = ['Nombre', 'Giro', 'Diseño', 'Tu toque', 'Productos', 'Compartir'];
const COLORS = ['#1A1A1A', '#7A3019', '#C2456B', '#D9381E', '#E08A00', '#2E8B00', '#0E7C5A', '#1D4ED8', '#5B3FB5'];
/** Tienda de ejemplo que presta sus productos para la vista previa de cada plantilla. */
const SAMPLE: Record<EngineKey, string> = { fashion: 'moda', food: 'comida', restaurant: 'comida', business: 'tecnologia' };
const DRAFT = 'bizly-borrador-tienda';

interface Draft {
  name: string;
  link: string | null; // null = se arma solo con el nombre
  category: string;
  engine: EngineKey | '';
  color: string;
  whatsapp: string;
  tagline: string;
}

function firstDraft(): Draft {
  const demo = findDemo(readStart().demo || '');
  const base: Draft = { name: '', link: null, category: demo?.business.category || '', engine: demo?.engine || '', color: demo?.color || '#2E8B00', whatsapp: '', tagline: '' };
  try {
    return { ...base, ...JSON.parse(localStorage.getItem(DRAFT) || '{}') };
  } catch {
    return base;
  }
}

/** Crear la tienda en 6 pasos. La tienda nace al terminar el 4; el 5 y el 6 ya son sobre la real. */
export default function Onboarding() {
  const { user, business, loading: authLoading, refreshBusiness } = useAuth();
  const navigate = useNavigate();
  // Cada paso es una entrada del historial: el botón Atrás del celular regresa un paso y no saca de aquí.
  const step = (useLocation().state as { step?: number } | null)?.step ?? 0;
  const placed = useRef(false);
  const [draft, setDraft] = useState<Draft>(firstDraft);
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));
  const liked = findDemo(readStart().demo || '');

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT, JSON.stringify(draft));
    } catch {
      // Sin almacenamiento, el borrador vive mientras la página esté abierta.
    }
  }, [draft]);

  // Si ya tiene tienda, retoma donde iba: productos o compartir.
  const id = business?.id;
  useEffect(() => {
    if (!id) return;
    loadProducts(id)
      .then((list) => {
        setProducts(list);
        placed.current = true;
        if (step < 4) navigate('/onboarding', { replace: true, state: { step: list.length ? 5 : 4 } });
      })
      .catch(() => setProducts([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Con la tienda ya creada, regresar a los pasos de antes no tiene caso: va a su panel.
  const tooFar = !!id && !!products && placed.current && step < 4;
  useEffect(() => {
    if (tooFar) navigate('/dashboard', { replace: true });
  }, [tooFar, navigate]);

  const shown = useRef(step);
  useEffect(() => {
    if (shown.current === step) return;
    shown.current = step;
    window.scrollTo(0, 0);
    setTimeout(() => title.current?.focus(), 30);
  }, [step]);

  function go(to: number, replace = false) {
    setError('');
    navigate('/onboarding', { replace, state: { step: to } });
  }

  function back() {
    setError('');
    if (window.history.state?.idx > 0) navigate(-1);
    else go(step - 1, true);
  }

  async function next(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (step === 0) {
      const slug = slugify(draft.link ?? draft.name);
      const problem = slugProblem(slug);
      if (problem) return setError(problem);
      setBusy(true);
      try {
        if ((await getDoc(doc(db, 'businesses', slug))).exists()) return setError('Ese enlace ya lo tiene otra tienda. Cámbialo un poco.');
      } catch {
        return setError('No hay internet. Revisa tu conexión e intenta de nuevo.');
      } finally {
        setBusy(false);
      }
      return go(1);
    }
    if (step === 1) {
      if (!draft.category) return setError('Elige el giro que más se parezca.');
      if (!draft.engine) patch({ engine: getStoreEngine({ category: draft.category } as Business).key });
      return go(2);
    }
    if (step === 2) return go(3);
    if (step === 3) return create();
  }

  async function create() {
    if (!user) return;
    const slug = slugify(draft.link ?? draft.name);
    const phone = waNumber(draft.whatsapp);
    if (phone.length < 11) return setError('Revisa tu WhatsApp: son 10 dígitos.');
    setBusy(true);
    try {
      if ((await getDoc(doc(db, 'businesses', slug))).exists()) {
        go(0);
        return setError('Mientras tanto alguien tomó ese enlace. Escribe otro.');
      }
      const created: Business = {
        id: slug,
        ownerId: user.uid,
        name: draft.name.trim(),
        slug,
        category: draft.category,
        description: '',
        whatsapp: phone,
        theme: 'minimalista',
        primaryColor: draft.color,
        ...(draft.engine ? { templateEngine: draft.engine } : {}),
        ...(draft.tagline.trim() ? { tagline: draft.tagline.trim() } : {}),
        plan: 'gratis',
        productCount: 0,
        createdAt: Date.now(),
      };
      // Cada negocio vive en su propio documento con id = enlace.
      await setDoc(doc(db, 'businesses', slug), created);
      track('tienda');
      const { invitedBy } = readStart();
      if (invitedBy) await saveReferral(created, invitedBy);
      clearStart();
      try {
        localStorage.removeItem(DRAFT);
      } catch {
        // nada que limpiar
      }
      setProducts([]);
      go(4, true);
      await refreshBusiness();
    } catch {
      setError('No se pudo crear tu tienda. Revisa tu internet e intenta de nuevo.');
    } finally {
      setBusy(false);
    }
  }

  if (authLoading || tooFar || (business && products === null)) {
    return <div className="min-h-screen flex items-center justify-center text-black/60">Cargando...</div>;
  }

  const engine = draft.engine || 'fashion';
  const showPreview = step === 2 || step === 3;
  const input = 'w-full mt-1.5 px-4 py-3 text-base border border-black/25 rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green';
  const heading = (text: string, help: string) => (
    <>
      <h1 ref={title} tabIndex={-1} className="font-heading font-bold text-3xl lg:text-4xl tracking-tight leading-tight outline-none">{text}</h1>
      <p className="mt-2.5 text-black/70 text-lg leading-relaxed">{help}</p>
    </>
  );
  const submit = (text: string) => (
    <>
    {error && <p role="alert" className="mt-6 -mb-3 p-4 rounded-lg bg-red-50 text-red-800 font-medium">{error}</p>}
    <div className="mt-8 flex items-center gap-3">
      {step > 0 && step < 4 && (
        <button type="button" onClick={back} className="min-h-[52px] px-5 rounded-lg border border-black/25 font-heading font-semibold">
          Atrás
        </button>
      )}
      <button type="submit" disabled={busy} className="flex-1 min-h-[52px] px-6 rounded-lg bg-bizly-lime text-bizly-dark font-heading font-semibold text-lg disabled:opacity-60">
        {busy ? 'Un momento...' : text}
      </button>
    </div>
    </>
  );

  const panels: ReactNode[] = [
    <form key="0" onSubmit={next}>
      {heading('¿Cómo se llama tu negocio?', 'Así aparece en tu tienda y en los mensajes de tus pedidos.')}
      <label className="block mt-7 font-medium">
        Nombre del negocio
        <input className={input} value={draft.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Ej. Boutique Luna" maxLength={60} required />
      </label>
      <label className="block mt-5 font-medium">
        El enlace de tu tienda
        <span className="flex items-center mt-1.5 border border-black/25 rounded-lg focus-within:ring-2 focus-within:ring-bizly-green overflow-hidden font-normal">
          <span className="pl-4 text-black/60 truncate max-w-[56%]">{window.location.host}/</span>
          <input
            className="flex-1 min-w-0 py-3 pr-4 font-medium focus:outline-none"
            value={draft.link ?? slugify(draft.name)}
            onChange={(e) => patch({ link: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') })}
            placeholder="mi-tienda"
            autoCapitalize="none"
            maxLength={40}
          />
        </span>
        <span className="block mt-1.5 text-sm font-normal text-black/60">Es lo único que después no se puede cambiar.</span>
      </label>
      {submit('Continuar')}
    </form>,

    <form key="1" onSubmit={next}>
      {heading('¿Qué vendes?', 'Con esto te proponemos la plantilla que mejor le queda.')}
      <div role="radiogroup" aria-label="Giro" className="mt-6 grid grid-cols-2 border-t border-l border-black/20">
        {BUSINESS_CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            role="radio"
            aria-checked={draft.category === c.value}
            onClick={() => patch({ category: c.value, engine: liked && liked.business.category === c.value ? liked.engine : getStoreEngine({ category: c.value } as Business).key })}
            className={`min-h-[68px] px-4 py-3 text-left leading-snug border-r border-b border-black/20 ${draft.category === c.value ? 'bg-bizly-dark text-white font-semibold' : 'hover:bg-black/[0.04]'}`}
          >
            {c.label}
          </button>
        ))}
      </div>
      {submit('Continuar')}
    </form>,

    <form key="2" onSubmit={next}>
      {heading('Elige tu diseño', 'Los cuatro son gratis y los puedes cambiar cuando quieras. Tócalos para verlos con tu nombre.')}
      {liked?.studio && (
        <p className="mt-4 p-4 bg-black/[0.05] rounded-lg">
          El diseño de {liked.store} es de BIZLY STUDIO, del plan Negocio. Te preparamos la plantilla más parecida; en tu panel puedes abrir Studio y probarlo sin pagar.
        </p>
      )}
      <div role="radiogroup" aria-label="Plantilla" className="mt-6 grid grid-cols-2 gap-4">
        {Object.values(ALL_ENGINES).map((e) => (
          <button
            key={e.key}
            type="button"
            role="radio"
            aria-checked={engine === e.key}
            onClick={() => patch({ engine: e.key })}
            className={`text-left rounded-lg overflow-hidden border-2 ${engine === e.key ? 'border-bizly-green' : 'border-black/15'}`}
          >
            <img src={`/plantillas/${e.key}.webp`} alt="" width={468} height={912} className="w-full aspect-[4/4.4] object-cover object-top" />
            <span className="block p-3">
              <span className="block font-heading font-semibold">{e.engineName}</span>
              <span className="block text-sm text-black/65 leading-snug mt-0.5">{e.hint}</span>
            </span>
          </button>
        ))}
      </div>
      {submit('Usar este diseño')}
    </form>,

    <form key="3" onSubmit={next}>
      {heading('Dale tu toque', 'Tu color, tu frase y el WhatsApp donde quieres recibir los pedidos.')}
      <label className="block mt-7 font-medium">
        WhatsApp para recibir pedidos
        <input className={input} type="tel" inputMode="tel" autoComplete="tel-national" value={draft.whatsapp} onChange={(e) => patch({ whatsapp: e.target.value })} placeholder="33 1234 5678" required />
      </label>
      <label className="block mt-5 font-medium">
        Tu frase <span className="font-normal text-black/60">(opcional)</span>
        <input className={input} value={draft.tagline} onChange={(e) => patch({ tagline: e.target.value })} placeholder="Ej. Postres para hoy mismo" maxLength={60} />
      </label>
      <fieldset className="mt-5">
        <legend className="font-medium">El color de tu marca</legend>
        <div className="mt-2.5 flex flex-wrap gap-2.5">
          {COLORS.map((c) => (
            <button key={c} type="button" aria-label={`Color ${c}`} aria-pressed={draft.color === c} onClick={() => patch({ color: c })} className={`w-11 h-11 rounded-full ring-offset-2 ${draft.color === c ? 'ring-[3px] ring-bizly-ink' : ''}`} style={{ backgroundColor: c }} />
          ))}
          <label className="h-11 px-4 rounded-full border border-black/25 flex items-center gap-2 cursor-pointer text-[15px]">
            Otro
            <input type="color" value={draft.color} onChange={(e) => patch({ color: e.target.value })} className="w-6 h-6 bg-transparent" />
          </label>
        </div>
      </fieldset>
      {submit('Crear mi tienda')}
    </form>,

    business && (
      <div key="4">
        {heading(
          products?.length ? `Van ${products.length}. Se está armando.` : 'Tu tienda ya existe. Ahora llénala.',
          products?.length ? 'Agrega otro o sigue; puedes subir más cuando quieras.' : 'Empieza con el producto que más vendes. Con foto y precio basta.'
        )}
        {products && products.length > 0 && (
          <ul className="mt-5 flex gap-3 overflow-x-auto no-scrollbar">
            {products.map((p) => (
              <li key={p.id} className="w-24 shrink-0 text-sm leading-tight">
                {p.imageUrl ? <img src={p.imageUrl} alt="" className="w-24 h-24 object-cover rounded-lg" /> : <span className="block w-24 h-24 rounded-lg bg-black/10" />}
                <span className="block mt-1.5 truncate">{p.name}</span>
              </li>
            ))}
          </ul>
        )}
        <QuickProduct key={products?.length} business={business} count={products?.length || 0} onSaved={(p) => { setProducts((l) => [...(l || []), p]); window.scrollTo(0, 0); }} />
        <button onClick={() => go(5)} className={`mt-4 w-full min-h-[52px] rounded-lg font-heading font-semibold ${products?.length ? 'bg-bizly-dark text-white' : 'text-black/70 underline underline-offset-4'}`}>
          {products?.length ? 'Seguir y compartir mi tienda' : 'Los subo después'}
        </button>
      </div>
    ),

    business && (
      <div key="5">
        {heading(
          products?.length ? 'Tu tienda ya está abierta' : 'Tu enlace ya funciona',
          products?.length ? 'Mándasela primero a alguien que ya te haya comprado: es quien más fácil te vuelve a pedir.' : 'Antes de compartirlo, sube al menos un producto para que quien entre encuentre algo.'
        )}
        <div className="mt-6 space-y-5">
          <ShareStoreCard business={business} />
          <InstallCard always />
          <section className="border border-black/15 rounded-xl p-5 sm:p-7">
            <h2 className="font-heading text-lg font-semibold">Tu logo</h2>
            <p className="text-sm text-black/65 mt-1 mb-4">Sale en tu tienda y cuando compartes el enlace. Lo puedes subir ahora o después.</p>
            <LogoUploader />
          </section>
          <div className="grid sm:grid-cols-2 gap-3">
            <a href={storePath(business.slug)} target="_blank" rel="noreferrer" className="min-h-[52px] grid place-items-center rounded-lg border border-black/25 font-heading font-semibold">
              Ver mi tienda
            </a>
            <button onClick={() => (products?.length ? navigate('/dashboard') : go(4))} className="min-h-[52px] rounded-lg bg-bizly-lime text-bizly-dark font-heading font-semibold">
              {products?.length ? 'Ir a mi panel' : 'Subir un producto'}
            </button>
          </div>
          {!products?.length && (
            <p className="text-center"><Link to="/dashboard" className="underline underline-offset-4">Ir a mi panel</Link></p>
          )}
        </div>
      </div>
    ),
  ];

  return (
    <div className="min-h-screen bg-white text-bizly-ink">
      <header className="bg-bizly-dark text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-4 flex items-center justify-between gap-6">
          <img src="/logo.png" alt="Bizly Store" className="h-9 w-auto" />
          <p className="text-[15px]">Paso {step + 1} de {STEPS.length}: <strong>{STEPS[step]}</strong></p>
        </div>
        <div role="progressbar" aria-label="Avance" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={step + 1} className="grid grid-cols-6 gap-1">
          {STEPS.map((s, i) => <span key={s} className={`h-1.5 ${i <= step ? 'bg-bizly-lime' : 'bg-white/20'}`} />)}
        </div>
      </header>
      <div className={`max-w-6xl mx-auto px-5 sm:px-6 py-8 lg:py-14 ${showPreview ? 'lg:grid lg:grid-cols-[1fr_360px] lg:gap-20' : ''}`}>
        <main className={showPreview ? 'max-w-xl' : 'max-w-xl mx-auto'}>
          {panels[step]}
        </main>
        {showPreview && <Preview draft={draft} engine={engine} />}
      </div>
    </div>
  );
}

/** La plantilla con el nombre y el color de la persona, y productos prestados. */
function Preview({ draft, engine }: { draft: Draft; engine: EngineKey }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const sample = SAMPLE[engine];
  const send = () => {
    const look: Partial<Business> = {
      name: draft.name || 'Tu negocio', primaryColor: draft.color, templateEngine: engine, studio: null, location: '', aboutText: '',
      tagline: draft.tagline || draft.name || 'Tu negocio', description: '',
    };
    frame.current?.contentWindow?.postMessage({ type: 'bizly-design', draft: look }, window.location.origin);
  };
  useEffect(() => {
    send();
    const onReady = (e: MessageEvent) => e.origin === window.location.origin && e.data?.type === 'bizly-preview-ready' && send();
    window.addEventListener('message', onReady);
    return () => window.removeEventListener('message', onReady);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft, engine]);
  return (
    <aside className="mt-10 lg:mt-0">
      <div className="lg:sticky lg:top-8 mx-auto w-[300px]">
        <div className="rounded-[2.1rem] bg-black p-[7px]">
          <div className="rounded-[1.7rem] overflow-hidden bg-white" style={{ width: 286, height: 560 }}>
            <iframe key={sample} ref={frame} title="Vista previa de tu tienda" src={`/ejemplos/${sample}?preview=1`} style={{ width: 390, height: 764, transform: 'scale(.7333)', transformOrigin: '0 0', border: 0 }} />
          </div>
        </div>
        <p className="mt-4 text-center text-sm text-black/60">Así se vería. Los productos son de muestra.</p>
      </div>
    </aside>
  );
}
