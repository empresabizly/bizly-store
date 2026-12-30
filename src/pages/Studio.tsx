import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import { useAuth } from '../context/AuthContext';
import { PLAN_FEATURES, getPlanFeatures } from '../config/plans';
import { STUDIO_LEVEL } from '../config/studio';
import { storePath } from '../config/site';
import { Business, Category } from '../types';
import Canvas, { DEVICES, Device } from '../studio/Canvas';
import { Glyph } from '../studio/controls';
import PresetPanel from '../studio/PresetPanel';
import SectionList from '../studio/SectionList';
import SectionPanel, { FooterPanel, NavPanel } from '../studio/SectionPanel';
import StylePanel from '../studio/StylePanel';
import { useStudio } from '../studio/useStudio';

type Tab = 'secciones' | 'estilo' | 'disenos';
const TABS: Record<Tab, string> = { secciones: 'Secciones', estilo: 'Estilo', disenos: 'Diseños' };
const PAGES = [
  { label: 'Inicio', path: '/' },
  { label: 'Catálogo', path: '/?ver=todo' },
  { label: 'Producto', path: '/producto/muestra' },
];

export default function Studio() {
  const { business, loading, refreshBusiness } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading && !business) navigate('/onboarding');
  }, [loading, business, navigate]);
  if (!business) return <div className="min-h-screen flex items-center justify-center text-black/60">Abriendo Studio...</div>;
  return <Editor key={business.id} business={business} refresh={refreshBusiness} />;
}

function Editor({ business, refresh }: { business: Business; refresh: () => Promise<void> }) {
  const api = useStudio(business, refresh);
  const { draft, status, dirty } = api;
  const frame = useRef<HTMLIFrameElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>('secciones');
  const [open, setOpen] = useState(''); // sección abierta, "menu" o "pie"
  const [device, setDevice] = useState<Device>(() => (window.innerWidth < 1024 ? 'celular' : 'computadora'));
  const [page, setPage] = useState('/');
  const [full, setFull] = useState(false); // celular: ver solo la tienda
  const [askUpgrade, setAskUpgrade] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);

  const allowed = getPlanFeatures(business).designLevel >= STUDIO_LEVEL;
  const active = !!business.studio?.active;
  const section = draft.studio.sections.find((s) => s.id === open);

  useEffect(() => {
    getDocs(query(collection(db, 'categories'), where('businessId', '==', business.id)))
      .then((snap) => setCategories(snap.docs.map((d) => (d.data() as Category).name)))
      .catch(() => {});
  }, [business.id]);

  // ---------- Conversación con la vista previa ----------
  const post = (message: object) => frame.current?.contentWindow?.postMessage(message, window.location.origin);
  const sendDraft = () =>
    post({
      type: 'bizly-design',
      draft: { primaryColor: draft.primaryColor, studio: draft.studio, design: { ...business.design, ...draft.content } },
    });

  useEffect(() => {
    sendDraft();
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'bizly-preview-ready') sendDraft();
      if (e.data?.type === 'bizly-pick') {
        setTab('secciones');
        setOpen(e.data.id);
        setFull(false);
      }
    }
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  useEffect(() => {
    post({ type: 'bizly-select', id: section ? section.id : '' });
    panel.current?.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab]);

  function goTo(path: string) {
    setPage(path);
    post({ type: 'bizly-go', path });
  }
  function openSection(id: string) {
    setOpen(id);
    if (id && page !== '/') goTo('/');
  }

  // Avisa antes de cerrar con cambios sin publicar.
  const edited = dirty && api.canUndo;
  useEffect(() => {
    if (!edited) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [edited]);

  const publish = () => (allowed ? api.save() : setAskUpgrade(true));
  const iconButton = 'w-10 h-10 flex items-center justify-center rounded-md disabled:opacity-30 hover:bg-white/10';

  const message =
    status === 'error'
      ? 'No se pudo publicar. Revisa tu internet e intenta de nuevo.'
      : status === 'saved' && !dirty
      ? 'Publicado. Tus clientes ya lo ven.'
      : !allowed
      ? `Pruébalo todo. Para publicarlo se necesita el plan ${PLAN_FEATURES.negocio.label}.`
      : dirty
      ? 'Tus clientes no ven los cambios hasta que publiques.'
      : 'Tu tienda está al día.';

  return (
    <div className="h-dvh flex flex-col bg-[#E9EAEC] text-bizly-ink overflow-hidden">
      <header className="shrink-0 h-14 bg-bizly-dark text-white flex items-center gap-1 lg:gap-2 px-2 lg:px-4">
        <Link
          to="/dashboard/diseno"
          onClick={(e) => {
            if (edited && !window.confirm('Tienes cambios sin publicar. ¿Salir y perderlos?')) e.preventDefault();
          }}
          aria-label="Salir de Studio"
          className={iconButton}
        >
          <Glyph name="back" />
        </Link>
        <h1 className="font-heading font-bold tracking-tight text-[15px] lg:text-lg whitespace-nowrap mr-auto lg:w-[290px] lg:mr-0">BIZLY STUDIO</h1>

        <select
          aria-label="Página que se muestra"
          value={page}
          onChange={(e) => goTo(e.target.value)}
          className="hidden lg:block bg-white/10 rounded-md h-10 px-3 text-sm [&>option]:text-black"
        >
          {PAGES.map((p) => (
            <option key={p.path} value={p.path}>
              {p.label}
            </option>
          ))}
        </select>

        <div role="group" aria-label="Tamaño de la vista previa" className="hidden sm:flex lg:mx-auto">
          {(Object.keys(DEVICES) as Device[]).map((d) => (
            <button key={d} aria-label={DEVICES[d].label} title={DEVICES[d].label} aria-pressed={device === d} onClick={() => setDevice(d)} className={`${iconButton} ${device === d ? 'bg-white/20' : ''}`}>
              <Glyph name={d === 'celular' ? 'phone' : d === 'tablet' ? 'tablet' : 'desktop'} />
            </button>
          ))}
        </div>

        <button aria-label="Deshacer" title="Deshacer" onClick={api.undo} disabled={!api.canUndo} className={iconButton}>
          <Glyph name="undo" />
        </button>
        <button aria-label="Rehacer" title="Rehacer" onClick={api.redo} disabled={!api.canRedo} className={`${iconButton} max-sm:hidden`}>
          <Glyph name="redo" />
        </button>
        <button
          onClick={publish}
          disabled={status === 'saving' || !dirty}
          className="shrink-0 h-10 px-4 lg:px-6 rounded-md bg-bizly-green text-white text-sm font-semibold disabled:opacity-50"
        >
          {status === 'saving' ? 'Publicando...' : 'Publicar'}
        </button>
      </header>

      <p role="status" className={`shrink-0 px-4 py-1.5 text-[13px] text-center ${status === 'error' ? 'bg-red-100 text-red-800' : 'bg-white border-b border-black/10 text-black/70'}`}>
        {message}
      </p>

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row-reverse">
        <div className={`relative lg:flex-1 lg:h-auto min-w-0 p-2.5 lg:p-5 ${full ? 'flex-1' : 'h-[42%]'}`}>
          <Canvas device={device} frame={frame} src={`${storePath(business.slug)}?preview=1`} />
          <button
            onClick={() => setFull((f) => !f)}
            aria-label={full ? 'Volver a editar' : 'Ver la tienda completa'}
            className="lg:hidden absolute top-4 right-4 w-10 h-10 rounded-md bg-bizly-dark text-white flex items-center justify-center"
          >
            <Glyph name={full ? 'close' : 'expand'} size={18} />
          </button>
        </div>

        {full && (
          <div className="sm:hidden shrink-0 bg-bizly-dark text-white flex justify-center gap-2 py-1.5">
            {(Object.keys(DEVICES) as Device[]).map((d) => (
              <button key={d} aria-pressed={device === d} onClick={() => setDevice(d)} className={`px-3 h-10 rounded-md text-sm ${device === d ? 'bg-white/20' : ''}`}>
                {DEVICES[d].label}
              </button>
            ))}
          </div>
        )}

        <aside className={`bg-white flex-1 min-h-0 lg:flex-none lg:w-[372px] flex flex-col border-t lg:border-t-0 lg:border-r border-black/15 ${full ? 'max-lg:hidden' : ''}`}>
          <div role="tablist" className="shrink-0 flex border-b border-black/15">
            {(Object.keys(TABS) as Tab[]).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => {
                  setTab(t);
                  setOpen('');
                }}
                className={`flex-1 h-12 text-[15px] border-b-2 ${tab === t ? 'border-bizly-green font-semibold' : 'border-transparent text-black/65'}`}
              >
                {TABS[t]}
              </button>
            ))}
          </div>
          <div ref={panel} className="flex-1 overflow-y-auto overscroll-contain">
            {tab === 'estilo' ? (
              <StylePanel api={api} sample={business.name} />
            ) : tab === 'disenos' ? (
              <PresetPanel
                api={api}
                onApply={() => {
                  if (page !== '/') goTo('/');
                  post({ type: 'bizly-top' });
                }}
              />
            ) : open === 'menu' ? (
              <NavPanel api={api} onBack={() => setOpen('')} />
            ) : open === 'pie' ? (
              <FooterPanel api={api} onBack={() => setOpen('')} />
            ) : section ? (
              <SectionPanel api={api} section={section} business={business} categories={categories} onBack={() => setOpen('')} onOpen={openSection} />
            ) : (
              <>
                <SectionList api={api} onOpen={openSection} />
                {active && allowed && (
                  <div className="p-5 text-sm">
                    <button
                      onClick={() => window.confirm('Tu tienda volverá al diseño normal. Lo que hiciste en Studio se guarda para después.') && api.save(false)}
                      className="underline underline-offset-4 py-1"
                    >
                      Volver al diseño normal
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </aside>
      </div>

      {askUpgrade && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setAskUpgrade(false)} />
          <div role="dialog" aria-modal="true" aria-label="Plan necesario" className="relative bg-white rounded-lg p-6 w-full max-w-sm">
            <h2 className="font-heading text-lg font-bold">Publica con el plan {PLAN_FEATURES.negocio.label}</h2>
            <p className="text-[15px] text-black/70 mt-2">
              BIZLY STUDIO viene en ese plan, de ${PLAN_FEATURES.negocio.monthlyPrice} MXN al mes. Tu diseño sigue aquí mientras no cierres esta página.
            </p>
            <Link to="/dashboard/plan" target="_blank" className="block w-full mt-5 py-3 rounded-md bg-bizly-dark text-white font-semibold text-center">
              Ver planes
            </Link>
            <button onClick={() => setAskUpgrade(false)} className="w-full mt-1 py-3 text-[15px] font-medium">
              Seguir probando
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
