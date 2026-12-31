import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '../firebase/config';
import Dialog, { dialogMain, dialogOther, dialogPlain } from '../components/Dialog';
import PublishedDialog from '../components/PublishedDialog';
import { useAuth } from '../context/AuthContext';
import { PLAN_FEATURES, getPlanFeatures } from '../config/plans';
import { STUDIO_LEVEL } from '../config/studio';
import { storePath, storeUrl } from '../config/site';
import { Business, Category, Product } from '../types';
import Canvas, { DEVICES, Device } from '../studio/Canvas';
import { Glyph } from '../studio/controls';
import PresetPanel from '../studio/PresetPanel';
import SectionList from '../studio/SectionList';
import SectionPanel, { FooterPanel, NavPanel } from '../studio/SectionPanel';
import StylePanel from '../studio/StylePanel';
import { useStudio } from '../studio/useStudio';

type Tab = 'disenos' | 'secciones' | 'estilo';
// En el orden en que se arma una tienda.
const TABS: Record<Tab, string> = { disenos: 'Diseños', secciones: 'Contenido', estilo: 'Estilo' };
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
  const { draft, status, dirty, unsaved } = api;
  const navigate = useNavigate();
  const frame = useRef<HTMLIFrameElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [tab, setTab] = useState<Tab>(business.studio || api.recovered ? 'secciones' : 'disenos');
  const [open, setOpen] = useState(''); // sección abierta, "menu" o "pie"
  const [device, setDevice] = useState<Device>(() => (window.innerWidth < 1024 ? 'celular' : 'computadora'));
  const [page, setPage] = useState('/');
  const [full, setFull] = useState(false); // celular: ver solo la tienda
  const [dialog, setDialog] = useState<'' | 'publicado' | 'salir' | 'plan'>('');
  const [notice, setNotice] = useState(''); // aviso corto con opción de deshacer
  const [categories, setCategories] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]); // para las miniaturas de los diseños

  const allowed = getPlanFeatures(business).designLevel >= STUDIO_LEVEL;
  const active = !!business.studio?.active;
  const section = draft.studio.sections.find((s) => s.id === open);

  useEffect(() => {
    getDocs(query(collection(db, 'categories'), where('businessId', '==', business.id)))
      .then((snap) => setCategories(snap.docs.map((d) => (d.data() as Category).name)))
      .catch(() => {});
    getDocs(query(collection(db, 'products'), where('businessId', '==', business.id), limit(12)))
      .then((snap) => setPhotos(snap.docs.map((d) => (d.data() as Product).imageUrl).filter((u): u is string => !!u)))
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

  // El borrador se queda en este aparato. Solo si el navegador no deja guardarlo se avisa al cerrar.
  const atRisk = unsaved && !api.kept;
  useEffect(() => {
    if (!atRisk) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [atRisk]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 7000);
    return () => clearTimeout(timer);
  }, [notice]);

  const leave = () => navigate('/dashboard/diseno');
  async function publish(thenLeave = false) {
    setNotice('');
    if (!allowed) return setDialog('plan');
    const ok = await api.save();
    if (!ok) return setDialog('');
    if (thenLeave) leave();
    else setDialog('publicado');
  }
  const iconButton = 'w-10 h-10 flex items-center justify-center rounded-md disabled:opacity-30 hover:bg-white/10';

  const [message, action]: [string, { label: string; run: () => void }?] =
    status === 'error'
      ? ['No se pudo publicar. Tus cambios siguen aquí. Revisa tu internet.', { label: 'Intentar otra vez', run: () => publish() }]
      : status === 'saving'
      ? ['Publicando tus cambios...']
      : api.recovered
      ? ['Recuperamos los cambios que no habías publicado.', { label: 'Descartarlos', run: api.discard }]
      : !dirty
      ? ['Todo publicado.']
      : !allowed
      ? [`Pruébalo todo. Para publicarlo se necesita el plan ${PLAN_FEATURES.negocio.label}.`]
      : unsaved
      ? ['Tienes cambios sin publicar.']
      : ['Elige un diseño, pon tus textos y fotos, y publica.'];

  return (
    <div className="h-dvh flex flex-col bg-[#E9EAEC] text-bizly-ink overflow-hidden">
      <header className="shrink-0 h-14 bg-bizly-dark text-white flex items-center gap-1 lg:gap-2 px-2 lg:px-4">
        <button aria-label="Salir de Studio" onClick={() => (unsaved ? setDialog('salir') : leave())} className={iconButton}>
          <Glyph name="back" />
        </button>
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
          onClick={() => publish()}
          disabled={status === 'saving' || !dirty}
          className={`shrink-0 h-10 px-4 lg:px-6 rounded-md text-white text-sm font-semibold flex items-center gap-1.5 ${dirty ? 'bg-bizly-green' : 'bg-white/10'}`}
        >
          {!dirty && <Glyph name="check" size={16} />}
          {status === 'saving' ? 'Publicando...' : dirty ? 'Publicar' : 'Publicado'}
        </button>
      </header>

      <div className={`shrink-0 px-4 min-h-[34px] text-[13px] flex items-center justify-center gap-x-3 text-center ${status === 'error' ? 'bg-red-100 text-red-800' : 'bg-white border-b border-black/10 text-black/75'}`}>
        <p role="status" className="py-1.5">{message}</p>
        {action && (
          <button onClick={action.run} className="shrink-0 py-1.5 font-semibold underline underline-offset-4">
            {action.label}
          </button>
        )}
        {active && !dirty && (
          <a href={storeUrl(business)} target="_blank" rel="noreferrer" className="shrink-0 py-1.5 font-semibold text-bizly-green underline underline-offset-4">
            Ver mi tienda
          </a>
        )}
      </div>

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

        <aside className={`relative bg-white flex-1 min-h-0 lg:flex-none lg:w-[372px] flex flex-col border-t lg:border-t-0 lg:border-r border-black/15 ${full ? 'max-lg:hidden' : ''}`}>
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
                photos={photos}
                onApply={(name) => {
                  setNotice(`Diseño ${name} puesto. Tus textos y fotos siguen ahí.`);
                  if (page !== '/') goTo('/');
                  post({ type: 'bizly-top' });
                }}
              />
            ) : open === 'menu' ? (
              <NavPanel api={api} onBack={() => setOpen('')} />
            ) : open === 'pie' ? (
              <FooterPanel api={api} onBack={() => setOpen('')} />
            ) : section ? (
              <SectionPanel api={api} section={section} business={business} categories={categories} onBack={() => setOpen('')} onOpen={openSection} onRemoved={() => setNotice('Quitaste una sección.')} />
            ) : (
              <>
                <SectionList api={api} onOpen={openSection} />
                {active && allowed && (
                  <div className="p-5 text-sm">
                    <button
                      onClick={async () => {
                        if (!window.confirm('Tu tienda volverá al diseño normal. Lo que publicaste en Studio se guarda para después.')) return;
                        if (await api.save(false)) setNotice('Tu tienda ya usa el diseño normal.');
                      }}
                      className="underline underline-offset-4 py-1"
                    >
                      Volver al diseño normal
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
          {notice && (
            <div className="absolute bottom-3 inset-x-3 z-20 bg-bizly-dark text-white rounded-md shadow-lg flex items-center gap-2 pl-4 pr-1 min-h-12 text-sm">
              <p role="status" className="flex-1 py-2">{notice}</p>
              {api.canUndo && status !== 'saved' && (
                <button
                  onClick={() => {
                    api.undo();
                    setNotice('');
                  }}
                  className="shrink-0 px-3 h-11 font-semibold underline underline-offset-4"
                >
                  Deshacer
                </button>
              )}
              <button aria-label="Cerrar aviso" onClick={() => setNotice('')} className="shrink-0 w-10 h-11 flex items-center justify-center">
                <Glyph name="close" size={14} />
              </button>
            </div>
          )}
        </aside>
      </div>

      {dialog === 'publicado' && <PublishedDialog business={business} onClose={() => setDialog('')} />}

      {dialog === 'salir' && (
        <Dialog title="Tienes cambios sin publicar" onClose={() => setDialog('')}>
          <p className="text-[15px] text-black/70 mt-2">Tus clientes todavía ven tu tienda como estaba antes.</p>
          <div className="mt-5 space-y-2">
            <button onClick={() => publish(true)} disabled={status === 'saving'} className={dialogMain}>
              {status === 'saving' ? 'Publicando...' : 'Publicar y salir'}
            </button>
            {api.kept && (
              <button onClick={leave} className={dialogOther}>
                Guardar para después
              </button>
            )}
            <button
              onClick={() => {
                api.discard();
                leave();
              }}
              className={`${dialogOther} text-red-700`}
            >
              Descartar los cambios
            </button>
            <button onClick={() => setDialog('')} className={dialogPlain}>
              Seguir editando
            </button>
          </div>
        </Dialog>
      )}

      {dialog === 'plan' && (
        <Dialog title={`Publica con el plan ${PLAN_FEATURES.negocio.label}`} onClose={() => setDialog('')}>
          <p className="text-[15px] text-black/70 mt-2">
            BIZLY STUDIO viene en ese plan, de ${PLAN_FEATURES.negocio.monthlyPrice} MXN al mes.
            {api.kept && ' Tu diseño se queda guardado en este aparato.'}
          </p>
          <div className="mt-5 space-y-2">
            <Link to="/dashboard/plan" target="_blank" className={dialogMain}>
              Ver planes
            </Link>
            <button onClick={() => setDialog('')} className={dialogPlain}>
              Seguir probando
            </button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
