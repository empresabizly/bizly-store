import { mix } from '../config/design';
import { Preset } from '../config/recipes';
import { toneVars } from '../config/studio';
import { SectionType, StudioSection } from '../types';
import { WIRES } from './wireframes';

interface Props {
  type: SectionType;
  layout: string;
  bg?: string;
  ink?: string;
  accent?: string;
  className?: string;
}

/** Dibujo esquemático de una composición. */
export function SectionThumb({ type, layout, bg = '#FFFFFF', ink = '#16171B', accent = '#2E8B00', className = '' }: Props) {
  const fill = { f: mix(ink, bg, 0.72), o: mix(ink, bg, 0.72), t: ink, l: mix(ink, bg, 0.6), a: accent };
  const wire = WIRES[type][layout] || Object.values(WIRES[type])[0];
  return (
    <svg viewBox="0 0 60 40" aria-hidden className={`block w-full ${className}`} style={{ backgroundColor: bg }}>
      {wire.split('|').map((piece, i) => {
        const [x, y, w, h, kind] = piece.split(' ');
        return <rect key={i} x={x} y={y} width={w} height={h} rx={kind === 'o' ? 7 : 0} fill={fill[kind as keyof typeof fill]} />;
      })}
    </svg>
  );
}

/** Un diseño completo en miniatura: sus primeras secciones, con sus colores. */
export function PresetThumb({ preset, accent }: { preset: Preset; accent: string }) {
  const { style, sections } = preset.recipe;
  const row = (s: StudioSection) => {
    const v = toneVars(style, accent, s.tone);
    return <SectionThumb key={s.id} type={s.type} layout={s.layout} bg={v['--store-bg']} ink={v['--ink']} accent={v['--accent']} />;
  };
  return <span className="block h-44 overflow-hidden">{sections.slice(0, 4).map(row)}</span>;
}
