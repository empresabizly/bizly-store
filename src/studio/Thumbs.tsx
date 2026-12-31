import { mix } from '../config/design';
import { SectionType } from '../types';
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
  const pieces = (WIRES[type][layout] || Object.values(WIRES[type])[0]).split('|').map((p) => p.split(' '));
  return (
    <svg viewBox="0 0 60 40" aria-hidden className={`block w-full ${className}`} style={{ backgroundColor: bg }}>
      {pieces.map(([x, y, w, h, kind], i) => (
        <rect key={i} x={x} y={y} width={w} height={h} rx={kind === 'o' ? 7 : 0} fill={fill[kind as keyof typeof fill]} />
      ))}
    </svg>
  );
}
