import { useEffect, useRef, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { deleteCloudinaryImage } from '../cloudinary/deleteImage';
import { allowedDesign } from '../config/design';
import { getPlanFeatures } from '../config/plans';
import { engineRecipe } from '../config/recipes';
import { normalize } from '../config/studio';
import { fingerprint } from '../utils/fingerprint';
import { Business, StoreDesign, StudioConfig, StudioSection, StudioStyle } from '../types';

export interface StudioDraft {
  primaryColor: string;
  studio: StudioConfig;
  /** Contenido que comparten el diseño normal y Studio. */
  content: Pick<StoreDesign, 'announcement' | 'gallery' | 'faq'>;
}

/** Firestore no acepta undefined: se quitan los campos vacíos antes de guardar. */
const clean = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

/** Punto de partida: lo guardado en Studio o, la primera vez, la tienda tal como está hoy. */
export function startDraft(business: Business): StudioDraft {
  const level = getPlanFeatures(business).designLevel;
  const today = engineRecipe(business, allowedDesign(business.design, level), level);
  const { announcement, gallery, faq } = business.design || {};
  const studio = normalize<StudioConfig>(business.studio || { ...today, active: true }, today);
  return {
    primaryColor: business.primaryColor || '#2E8B00',
    studio: { ...studio, active: true, sections: studio.sections.map(({ slot, ...s }) => s) },
    content: { announcement, gallery, faq },
  };
}

function imageIds(d: { studio?: StudioConfig | null; content: StudioDraft['content'] }): string[] {
  return [...(d.studio?.sections || []).map((s) => s.imageId), ...(d.content.gallery || []).map((g) => g.id)].filter((x): x is string => !!x);
}

// ---------- Borrador guardado en este aparato ----------
// Si se cierra la página sin publicar, los cambios siguen ahí al volver.

const draftKey = (b: Business) => `bizly-studio-${b.id}`;
/** Lo publicado cuando se hizo el borrador. Si ya cambió, el borrador es viejo y no se usa. */
const basis = (b: Business) => fingerprint([b.studio, b.design, b.primaryColor]);

function readDraft(business: Business): StudioDraft | null {
  try {
    const kept = JSON.parse(localStorage.getItem(draftKey(business)) || 'null');
    if (!kept?.draft?.studio || kept.basis !== basis(business)) return null;
    const start = startDraft(business);
    return {
      primaryColor: kept.draft.primaryColor || start.primaryColor,
      studio: { ...normalize<StudioConfig>(kept.draft.studio, start.studio), active: true },
      content: kept.draft.content || start.content,
    };
  } catch {
    return null;
  }
}
/** Guarda (o borra, con null) el borrador. Devuelve false si el navegador no lo permite. */
function keepDraft(business: Business, draft: StudioDraft | null): boolean {
  try {
    if (draft) localStorage.setItem(draftKey(business), JSON.stringify({ basis: basis(business), draft }));
    else localStorage.removeItem(draftKey(business));
    return true;
  } catch {
    return false;
  }
}

/** Sin internet Firestore espera para siempre: se corta para poder avisar. */
const withLimit = <T,>(p: Promise<T>) =>
  Promise.race([p, new Promise<never>((_, no) => setTimeout(() => no(new Error('Tardó demasiado')), 20000))]);

/** Borrador con deshacer y rehacer. Escribir seguido en un campo cuenta como un solo paso. */
export function useStudio(business: Business, refresh: () => Promise<void>) {
  const [state, setState] = useState(() => {
    const start = startDraft(business);
    const kept = readDraft(business);
    return { past: kept ? [start] : ([] as StudioDraft[]), now: kept || start, next: [] as StudioDraft[], start };
  });
  /** Lo último publicado (o el punto de partida), para saber si hay cambios pendientes. */
  const [base, setBase] = useState(() => fingerprint(state.start));
  const [recovered, setRecovered] = useState(state.past.length > 0);
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const last = useRef({ key: '', at: 0 });
  const draft = state.now;

  function change(update: (d: StudioDraft) => StudioDraft, key = '') {
    const same = !!key && last.current.key === key && Date.now() - last.current.at < 1200;
    last.current = { key, at: Date.now() };
    setStatus((s) => (s === 'saving' ? s : 'idle'));
    setRecovered(false);
    setState((s) => ({ ...s, past: same ? s.past : [...s.past.slice(-49), s.now], now: update(s.now), next: [] }));
  }
  const undo = () => {
    last.current.key = '';
    setState((s) => (s.past.length ? { ...s, past: s.past.slice(0, -1), now: s.past[s.past.length - 1], next: [s.now, ...s.next] } : s));
  };
  const redo = () => {
    last.current.key = '';
    setState((s) => (s.next.length ? { ...s, past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1) } : s));
  };

  const setStudio = (p: Partial<StudioConfig>, key?: string) => change((d) => ({ ...d, studio: { ...d.studio, ...p } }), key);
  const setStyle = (p: Partial<StudioStyle>, key?: string) =>
    change((d) => ({ ...d, studio: { ...d.studio, style: { ...d.studio.style, ...p } } }), key);
  const setSection = (id: string, p: Partial<StudioSection>, key?: string) =>
    change(
      (d) => ({ ...d, studio: { ...d.studio, sections: d.studio.sections.map((s) => (s.id === id ? { ...s, ...p } : s)) } }),
      key && `${id}-${key}`
    );
  const setContent = (p: Partial<StudioDraft['content']>, key?: string) =>
    change((d) => ({ ...d, content: { ...d.content, ...p } }), key);

  const unsaved = fingerprint(draft) !== base;
  /** Hay algo que publicar: cambios, o un Studio que todavía no está encendido. */
  const dirty = unsaved || !business.studio?.active;

  const [kept, setKept] = useState(true);
  useEffect(() => {
    setKept(keepDraft(business, unsaved ? draft : null));
  }, [business, draft, unsaved]);

  /** Regresa a lo último publicado. */
  function discard() {
    keepDraft(business, null);
    last.current.key = '';
    setRecovered(false);
    setState((s) => ({ ...s, past: [], now: s.start, next: [] }));
  }

  /** Publica el borrador, o apaga Studio sin borrar lo hecho. */
  async function save(active = true): Promise<boolean> {
    setStatus('saving');
    const { announcement, gallery, faq } = draft.content;
    const design: StoreDesign = {
      ...business.design,
      announcement: announcement?.trim() || undefined,
      gallery: gallery?.length ? gallery : undefined,
      faq: faq?.filter((f) => f.q.trim() && f.a.trim()),
    };
    if (!design.faq?.length) delete design.faq;
    const before = imageIds({ studio: business.studio, content: business.design || {} });
    try {
      if (!navigator.onLine) throw new Error('Sin internet');
      const ref = doc(db, 'businesses', business.id);
      if (active) {
        const studio = clean({ ...draft.studio, active: true });
        await withLimit(updateDoc(ref, { primaryColor: draft.primaryColor, studio, design: clean(design) }));
        // El banner del diseño normal puede usar la misma foto que una sección.
        const after = [...imageIds({ studio, content: design }), design.banner?.imageId];
        before.filter((id) => !after.includes(id)).forEach((id) => deleteCloudinaryImage(id));
        const done: StudioDraft = { ...draft, content: { announcement: design.announcement, gallery: design.gallery, faq: design.faq } };
        setBase(fingerprint(done));
        // Si se siguió editando mientras se publicaba, esos cambios se conservan.
        setState((s) => ({ ...s, start: done, now: s.now === draft ? done : s.now }));
      } else {
        await withLimit(updateDoc(ref, { 'studio.active': false }));
      }
      setRecovered(false);
      setStatus('saved');
    } catch {
      setStatus('error');
      return false;
    }
    // Ya quedó publicado: si falla volver a leer la tienda, no es un error de publicación.
    await refresh().catch(() => {});
    return true;
  }

  return {
    draft, dirty, unsaved, kept, recovered, status, save, discard, change, undo, redo, setStudio, setStyle, setSection, setContent,
    canUndo: state.past.length > 0,
    canRedo: state.next.length > 0,
  };
}

export type StudioApi = ReturnType<typeof useStudio>;
