import { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { StudioSection } from '../../types';
import { toneVars } from '../../config/studio';
import { useStore } from '../StoreContext';

/** Contenedor de sección: pone el tono y la marca para poder tocarla en Studio. */
export function Shell({ s, children, flush, className = '' }: { s: StudioSection; children: ReactNode; flush?: boolean; className?: string }) {
  const { recipe, business } = useStore();
  const tone = s.tone && s.tone !== 'base' ? (toneVars(recipe.style, business.primaryColor || '#2E8B00', s.tone) as CSSProperties) : undefined;
  return (
    <section data-section={s.id} className={`st-tone ${flush ? '' : 'st-sec'} ${className}`} style={tone}>
      {children}
    </section>
  );
}

/** Encabezado de sección en cuatro composiciones. */
export function Head({ s, title, more }: { s: StudioSection; title: string; more?: { label: string; to: string } }) {
  const { recipe } = useStore();
  const style = s.head || recipe.head;
  const text = s.title || title;
  const link = more && (
    <Link to={more.to} className="text-[15px] font-medium underline underline-offset-4 shrink-0">
      {more.label}
    </Link>
  );
  if (style === 'centrado') {
    return (
      <div className="flex flex-col items-center text-center gap-3 mb-8 lg:mb-12">
        <h2 className="st-h2">{text}</h2>
        {link}
      </div>
    );
  }
  if (style === 'linea') {
    return (
      <div className="flex items-baseline justify-between gap-6 border-t pt-4 mb-7 lg:mb-10" style={{ borderColor: 'var(--ink)' }}>
        <h2 className="st-h3">{text}</h2>
        {link}
      </div>
    );
  }
  if (style === 'gigante') {
    return (
      <div className="mb-6 lg:mb-9">
        <h2 className="st-h1">{text}</h2>
        {link && <div className="mt-3">{link}</div>}
      </div>
    );
  }
  return (
    <div className="flex items-end justify-between gap-6 mb-7 lg:mb-10">
      <h2 className="st-h2">{text}</h2>
      {link}
    </div>
  );
}

/** En Studio, una sección sin contenido explica qué le falta. Al público no le sale nada. */
export function Missing({ s, label, text }: { s: StudioSection; label: string; text: string }) {
  const { preview } = useStore();
  if (!preview) return null;
  return (
    <Shell s={s}>
      <div className="st-wrap">
        <div className="border-2 border-dashed st-line st-corner px-6 py-9 text-center">
          <p className="font-semibold">{label}</p>
          <p className="text-sm st-muted mt-1">{text}</p>
        </div>
      </div>
    </Shell>
  );
}
