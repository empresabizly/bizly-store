import { useMemo, useRef, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase/config';
import { deleteCloudinaryImage } from '../cloudinary/deleteImage';
import { allowedDesign } from '../config/design';
import { getPlanFeatures } from '../config/plans';
import { engineRecipe } from '../config/recipes';
import { normalize } from '../config/studio';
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

/** Borrador con deshacer y rehacer. Escribir seguido en un campo cuenta como un solo paso. */
export function useStudio(business: Business, refresh: () => Promise<void>) {
  const [state, setState] = useState(() => ({ past: [] as StudioDraft[], now: startDraft(business), next: [] as StudioDraft[] }));
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const last = useRef({ key: '', at: 0 });
  const draft = state.now;

  function change(update: (d: StudioDraft) => StudioDraft, key = '') {
    const same = !!key && last.current.key === key && Date.now() - last.current.at < 1200;
    last.current = { key, at: Date.now() };
    setStatus('idle');
    setState((s) => ({ past: same ? s.past : [...s.past.slice(-49), s.now], now: update(s.now), next: [] }));
  }
  const undo = () => {
    last.current.key = '';
    setState((s) => (s.past.length ? { past: s.past.slice(0, -1), now: s.past[s.past.length - 1], next: [s.now, ...s.next] } : s));
  };
  const redo = () => {
    last.current.key = '';
    setState((s) => (s.next.length ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1) } : s));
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

  const published = useMemo(() => {
    if (!business.studio?.active) return '';
    return JSON.stringify(startDraft(business));
  }, [business]);
  const dirty = JSON.stringify(draft) !== published;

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
    const before = [
      ...imageIds({ studio: business.studio, content: business.design || {} }),
    ];
    try {
      if (active) {
        const studio = clean({ ...draft.studio, active: true });
        await updateDoc(doc(db, 'businesses', business.id), { primaryColor: draft.primaryColor, studio, design: clean(design) });
        // El banner del diseño normal puede usar la misma foto que una sección.
        const after = [...imageIds({ studio, content: design }), design.banner?.imageId];
        before.filter((id) => !after.includes(id)).forEach((id) => deleteCloudinaryImage(id));
        setState((s) => ({ ...s, now: { ...s.now, content: { announcement: design.announcement, gallery: design.gallery, faq: design.faq } } }));
      } else {
        await updateDoc(doc(db, 'businesses', business.id), { 'studio.active': false });
      }
      await refresh();
      setStatus('saved');
      return true;
    } catch {
      setStatus('error');
      return false;
    }
  }

  return {
    draft, dirty, status, save, change, undo, redo, setStudio, setStyle, setSection, setContent,
    canUndo: state.past.length > 0,
    canRedo: state.next.length > 0,
  };
}

export type StudioApi = ReturnType<typeof useStudio>;
