import { mix } from '../config/design';
import { Preset } from '../config/recipes';
import { toneVars } from '../config/studio';
import { sized } from '../store/ui';
import { SectionType, StudioSection } from '../types';
import { WIRES } from './wireframes';

interface Props {
  type: SectionType;
  layout: string;
  bg?: string;
  ink?: string;
  accent?: string;
  className?: string;
  /** Fotos de la tienda para llenar los huecos; sin ellas se ve gris. */
  photos?: string[];
}

const isPhoto = (p: string[]) => p[4] === 'f';
/** ¿La pieza a queda encima de la foto b? */
const inside = (a: string[], b: string[]) => {
  const [x, y] = [+a[0] + +a[2] / 2, +a[1] + +a[3] / 2];
  return x > +b[0] && x < +b[0] + +b[2] && y > +b[1] && y < +b[1] + +b[3];
};

/** Dibujo esquemático de una composición. */
export function SectionThumb({ type, layout, bg = '#FFFFFF', ink = '#16171B', accent = '#2E8B00', className = '', photos = [] }: Props) {
  const fill = { f: mix(ink, bg, 0.72), o: mix(ink, bg, 0.72), t: ink, l: mix(ink, bg, 0.6), a: accent };
  const pieces = (WIRES[type][layout] || Object.values(WIRES[type])[0]).split('|').map((p) => p.split(' '));
  return (
    <svg viewBox="0 0 60 40" aria-hidden className={`block w-full ${className}`} style={{ backgroundColor: bg }}>
      {pieces.map(([x, y, w, h, kind], i) => {
        const photo = photos.length && isPhoto(pieces[i]) ? photos[pieces.slice(0, i).filter(isPhoto).length % photos.length] : '';
        if (photo) {
          const shaded = pieces.some((t) => 'tl'.includes(t[4]) && inside(t, pieces[i]));
          return (
            <g key={i}>
              <image href={sized(photo, 200)} x={x} y={y} width={w} height={h} preserveAspectRatio="xMidYMid slice" />
              {shaded && <rect x={x} y={y} width={w} height={h} fill="#000" opacity={0.4} />}
            </g>
          );
        }
        const over = photos.length > 0 && 'tl'.includes(kind) && pieces.some((p) => isPhoto(p) && inside(pieces[i], p));
        return <rect key={i} x={x} y={y} width={w} height={h} rx={kind === 'o' ? 7 : 0} fill={over ? '#FFFFFF' : fill[kind as keyof typeof fill]} />;
      })}
    </svg>
  );
}

/** Un diseño completo en miniatura: sus primeras secciones, con sus colores. */
export function PresetThumb({ preset, accent, photos }: { preset: Preset; accent: string; photos?: string[] }) {
  const { style, sections } = preset.recipe;
  const row = (s: StudioSection) => {
    const v = toneVars(style, accent, s.tone);
    return <SectionThumb key={s.id} type={s.type} layout={s.layout} bg={v['--store-bg']} ink={v['--ink']} accent={v['--accent']} photos={photos} />;
  };
  return <span className="block h-44 overflow-hidden">{sections.slice(0, 4).map(row)}</span>;
}
