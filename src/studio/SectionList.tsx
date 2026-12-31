import { KeyboardEvent, PointerEvent, useRef, useState } from 'react';
import { FOOTERS, MAX_SECTIONS, NAVS, SECTIONS, SECTION_TYPES, newSection, sectionName } from '../config/studio';
import { StudioSection } from '../types';
import { Glyph } from './controls';
import { SectionThumb } from './Thumbs';
import { StudioApi } from './useStudio';

interface Props {
  api: StudioApi;
  onOpen: (id: string) => void; // id de sección, o "menu" / "pie"
}

/** Lista de secciones: se arrastran con el dedo o el ratón, y con las flechas del teclado. */
export default function SectionList({ api, onOpen }: Props) {
  const { studio } = api.draft;
  const rows = useRef(new Map<string, HTMLLIElement>());
  const [drag, setDrag] = useState<{ id: string; order: string[] } | null>(null);
  const [adding, setAdding] = useState(false);
  const byId = new Map(studio.sections.map((s) => [s.id, s]));
  const list = drag ? (drag.order.map((id) => byId.get(id)).filter(Boolean) as StudioSection[]) : studio.sections;

  function onMove(e: PointerEvent) {
    if (!drag) return;
    const others = drag.order.filter((id) => id !== drag.id);
    // Posición = cuántas de las demás quedan por encima del dedo.
    const at = others.filter((id) => {
      const box = rows.current.get(id)?.getBoundingClientRect();
      return box && e.clientY > box.top + box.height / 2;
    }).length;
    const order = [...others.slice(0, at), drag.id, ...others.slice(at)];
    if (order.join() !== drag.order.join()) setDrag({ ...drag, order });
  }

  function drop() {
    if (drag && drag.order.join() !== studio.sections.map((s) => s.id).join()) {
      api.setStudio({ sections: drag.order.map((id) => byId.get(id)!) });
    }
    setDrag(null);
  }

  function onKey(e: KeyboardEvent, i: number) {
    const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
    if (to < 0 || to >= studio.sections.length) return;
    e.preventDefault();
    const next = [...studio.sections];
    [next[i], next[to]] = [next[to], next[i]];
    api.setStudio({ sections: next });
  }

  const fixed = (id: string, label: string, detail: string) => (
    <button onClick={() => onOpen(id)} className="w-full flex items-center justify-between px-5 py-3.5 text-left border-b border-black/10 hover:bg-black/[0.03]">
      <span className="font-medium text-[15px]">{label}</span>
      <span className="text-sm text-black/60">{detail}</span>
    </button>
  );

  if (adding) {
    return (
      <div>
        <div className="flex items-center gap-2 px-3 py-2 border-b border-black/10">
          <button aria-label="Volver" onClick={() => setAdding(false)} className="w-10 h-10 flex items-center justify-center">
            <Glyph name="back" />
          </button>
          <h2 className="font-semibold">Agregar sección</h2>
        </div>
        <ul className="p-4 grid grid-cols-2 gap-3">
          {SECTION_TYPES.map((type) => (
            <li key={type}>
              <button
                onClick={() => {
                  const s = newSection(type);
                  api.setStudio({ sections: [...studio.sections, s] });
                  setAdding(false);
                  onOpen(s.id);
                }}
                className="w-full text-left border border-black/15 rounded-md overflow-hidden hover:border-black/50"
              >
                <SectionThumb type={type} layout={Object.keys(SECTIONS[type].layouts)[0]} accent={api.draft.primaryColor} />
                <span className="block border-t border-black/10 px-3 py-2.5">
                  <span className="block text-sm font-semibold leading-tight">{SECTIONS[type].label}</span>
                  <span className="block text-[13px] text-black/60 leading-snug mt-1">{SECTIONS[type].hint}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div>
      <p className="px-5 py-3.5 text-sm text-black/65 border-b border-black/10">
        Toca una parte de tu tienda para cambiar sus textos y fotos. Arrástrala de los puntos para moverla.
      </p>
      {fixed('menu', 'Menú de arriba', NAVS[studio.nav.layout].label)}
      <ul>
        {list.map((s, i) => {
          const name = sectionName(s);
          return (
            <li
              key={s.id}
              ref={(el) => {
                if (el) rows.current.set(s.id, el);
                else rows.current.delete(s.id);
              }}
              className={`flex items-center border-b border-black/10 bg-white ${drag?.id === s.id ? 'relative z-10 shadow-lg ring-1 ring-black/20' : ''}`}
            >
              <button
                aria-label={`Mover ${name}. Usa las flechas arriba y abajo`}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  setDrag({ id: s.id, order: studio.sections.map((x) => x.id) });
                }}
                onPointerMove={onMove}
                onPointerUp={drop}
                onPointerCancel={() => setDrag(null)}
                onKeyDown={(e) => onKey(e, i)}
                className="shrink-0 w-11 h-16 flex items-center justify-center text-black/45 cursor-grab active:cursor-grabbing touch-none"
              >
                <Glyph name="drag" />
              </button>
              <button onClick={() => onOpen(s.id)} className={`flex-1 min-w-0 flex items-center gap-3 py-2.5 text-left ${s.hidden ? 'opacity-45' : ''}`}>
                <span className="w-14 shrink-0 border border-black/10">
                  <SectionThumb type={s.type} layout={s.layout} accent={api.draft.primaryColor} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium truncate">{name}</span>
                  <span className="block text-[13px] text-black/60 truncate">{SECTIONS[s.type].layouts[s.layout]}</span>
                </span>
              </button>
              <button
                aria-label={s.hidden ? `Mostrar ${name}` : `Ocultar ${name}`}
                onClick={() => api.setSection(s.id, { hidden: !s.hidden })}
                className="shrink-0 w-12 h-16 flex items-center justify-center text-black/60"
              >
                <Glyph name={s.hidden ? 'hidden' : 'eye'} />
              </button>
            </li>
          );
        })}
      </ul>
      {studio.sections.length < MAX_SECTIONS && (
        <button onClick={() => setAdding(true)} className="w-full flex items-center gap-2 px-5 py-4 border-b border-black/10 font-semibold text-[15px] text-bizly-green hover:bg-black/[0.03]">
          <Glyph name="plus" size={18} />
          Agregar sección
        </button>
      )}
      {fixed('pie', 'Pie de página', FOOTERS[studio.footer.layout].label)}
    </div>
  );
}
