import { ReactNode } from 'react';
import ImageUploader from '../components/ImageUploader';
import { MAX_FAQ, MAX_GALLERY } from '../config/design';
import { FOOTERS, HEADS, MAX_POINTS, NAVS, SECTIONS, TONES, newSection } from '../config/studio';
import { Business, StudioSection } from '../types';
import { Glyph, Group, More, Segments, Text, field } from './controls';
import { SectionThumb } from './Thumbs';
import { StudioApi } from './useStudio';

function PanelHead({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="flex items-center gap-1 px-3 py-2 border-b border-black/10 sticky top-0 bg-white z-10">
      <button aria-label="Volver a las secciones" onClick={onBack} className="w-10 h-10 flex items-center justify-center">
        <Glyph name="back" />
      </button>
      <h2 className="font-semibold">{title}</h2>
    </div>
  );
}

export function NavPanel({ api, onBack }: { api: StudioApi; onBack: () => void }) {
  const { nav } = api.draft.studio;
  return (
    <>
      <PanelHead title="Menú de arriba" onBack={onBack} />
      <Group>
        <Segments label="Acomodo" options={NAVS} value={nav.layout} onChange={(layout) => api.setStudio({ nav: { ...nav, layout } })} />
        <Segments label="Color" options={TONES} value={nav.tone} onChange={(tone) => api.setStudio({ nav: { ...nav, tone } })} />
      </Group>
      <Group title="Aviso arriba de tu tienda">
        <Text
          label="Déjalo vacío si no quieres aviso"
          value={api.draft.content.announcement}
          max={90}
          placeholder="Ej. Hoy entregamos hasta las 8 pm"
          onChange={(announcement) => api.setContent({ announcement }, 'aviso')}
        />
      </Group>
    </>
  );
}

export function FooterPanel({ api, onBack }: { api: StudioApi; onBack: () => void }) {
  const { footer } = api.draft.studio;
  return (
    <>
      <PanelHead title="Pie de página" onBack={onBack} />
      <Group>
        <Segments label="Acomodo" options={FOOTERS} value={footer.layout} onChange={(layout) => api.setStudio({ footer: { ...footer, layout } })} />
        <Segments label="Color" options={TONES} value={footer.tone} onChange={(tone) => api.setStudio({ footer: { ...footer, tone } })} />
      </Group>
    </>
  );
}

interface Props {
  api: StudioApi;
  section: StudioSection;
  business: Business;
  categories: string[];
  onBack: () => void;
  onOpen: (id: string) => void;
  onRemoved: () => void;
}

export default function SectionPanel({ api, section: s, business, categories, onBack, onOpen, onRemoved }: Props) {
  const set = (p: Partial<StudioSection>, key?: string) => api.setSection(s.id, p, key);
  const def = SECTIONS[s.type];
  const { sections } = api.draft.studio;

  const photo = (hint?: string) => (
    <Group title="Foto">
      {hint && <p className="text-sm text-black/65 mb-3">{hint}</p>}
      <ImageUploader
        key={`${s.id}-${s.imageId || ''}`}
        kind="covers"
        currentImageUrl={s.imageUrl}
        label="Subir foto"
        onUploaded={(r) => set({ imageUrl: r.url, imageId: r.cloudinaryId })}
        onRemoved={() => set({ imageUrl: undefined, imageId: undefined })}
      />
    </Group>
  );

  const content: Record<StudioSection['type'], ReactNode> = {
    portada: (
      <>
        <Group title="Texto">
          <Text
            label="Titular"
            value={s.title}
            max={70}
            placeholder={business.tagline || business.name}
            onChange={(title) => set({ title }, 'title')}
          />
          <Text label="Texto corto" value={s.text ?? business.description} max={200} rows={3} onChange={(text) => set({ text }, 'text')} />
          {s.layout !== 'producto' && (
            <Text label="Botón" value={s.button} max={26} placeholder="Automático" onChange={(button) => set({ button }, 'button')} />
          )}
        </Group>
        {photo('Si no subes una, se usa tu foto de portada o la de tu primer producto destacado.')}
      </>
    ),
    categorias: (
      <Group title="Texto">
        <Text label="Título" value={s.title} max={60} placeholder="Automático" onChange={(title) => set({ title }, 'title')} />
      </Group>
    ),
    productos: (
      <Group title="Qué productos">
        <label className="block mb-4">
          <span className="block text-sm text-black/65 mb-1">Mostrar</span>
          <select value={s.source || 'todos'} onChange={(e) => set({ source: e.target.value, auto: undefined })} className={field}>
            <option value="todos">Todos</option>
            <option value="destacados">Destacados</option>
            <option value="nuevos">Los más nuevos</option>
            <option value="ofertas">Ofertas</option>
            {categories.map((c) => (
              <option key={c} value={`cat:${c}`}>
                Categoría: {c}
              </option>
            ))}
          </select>
        </label>
        <label className="block mb-4">
          <span className="block text-sm text-black/65 mb-1">Cuántos: hasta {s.limit || 12}</span>
          <input
            type="range"
            min={2}
            max={s.layout === 'menu' || s.layout === 'por_categoria' || s.layout === 'lista' ? 120 : 24}
            value={s.limit || 12}
            onChange={(e) => set({ limit: Number(e.target.value) }, 'limit')}
            className="w-full accent-bizly-green"
          />
        </label>
        {(s.layout === 'cuadricula' || s.layout === 'por_categoria') && (
          <Segments
            label="Columnas en computadora"
            options={{ '2': { label: '2' }, '3': { label: '3' }, '4': { label: '4' } }}
            value={String(s.columns || 4) as '2' | '3' | '4'}
            onChange={(c) => set({ columns: Number(c) as 2 | 3 | 4 })}
          />
        )}
        <Text label="Título" value={s.title} max={60} placeholder="Automático" onChange={(title) => set({ title }, 'title')} />
      </Group>
    ),
    historia: (
      <>
        <Group title="Texto">
          <Text label="Título" value={s.title} max={70} placeholder={`Sobre ${business.name}`} onChange={(title) => set({ title }, 'title')} />
          <Text label="Tu historia" value={s.text ?? business.aboutText} max={1200} rows={6} onChange={(text) => set({ text }, 'text')} />
        </Group>
        {(s.layout === 'imagen_izq' || s.layout === 'imagen_der') && photo()}
      </>
    ),
    banner: (
      <>
        <Group title="Texto">
          <Text label="Título" value={s.title} max={60} placeholder="Ej. Colección de verano" onChange={(title) => set({ title }, 'title')} />
          <Text label="Texto corto" value={s.text} max={140} rows={2} onChange={(text) => set({ text }, 'text')} />
          <Text label="Botón" value={s.button} max={26} placeholder="Ej. Ver productos" onChange={(button) => set({ button }, 'button')} />
          <Segments
            label="El botón lleva a"
            options={{ todos: { label: 'Todos los productos' }, ofertas: { label: 'Ofertas' } }}
            value={s.source === 'ofertas' ? 'ofertas' : 'todos'}
            onChange={(source) => set({ source })}
          />
        </Group>
        {s.layout !== 'franja' && photo()}
      </>
    ),
    puntos: (
      <Group title="Texto">
        <Text label="Título" value={s.title} max={60} placeholder="Lo que hacemos" onChange={(title) => set({ title }, 'title')} />
        <Pairs
          items={(s.items || []).map((i) => [i.t, i.d])}
          max={MAX_POINTS}
          labels={['Nombre', 'Explicación']}
          add="Agregar punto"
          onChange={(items, key) => set({ items: items.map(([t, d]) => ({ t, d })) }, key)}
        />
      </Group>
    ),
    galeria: <GalleryFields api={api} title={s.title} onTitle={(title) => set({ title }, 'title')} />,
    preguntas: (
      <Group title="Preguntas">
        <Text label="Título" value={s.title} max={60} placeholder="Preguntas frecuentes" onChange={(title) => set({ title }, 'title')} />
        <Pairs
          items={(api.draft.content.faq || []).map((f) => [f.q, f.a])}
          max={MAX_FAQ}
          labels={['Pregunta', 'Respuesta']}
          add="Agregar pregunta"
          onChange={(items, key) => api.setContent({ faq: items.map(([q, a]) => ({ q, a })) }, key && `faq-${key}`)}
        />
      </Group>
    ),
    informacion: (
      <Group title="Texto">
        <Text label="Título" value={s.title} max={60} placeholder="Automático" onChange={(title) => set({ title }, 'title')} />
        <p className="text-sm text-black/65">El horario, la ubicación y la entrega se toman de Configuración, Información.</p>
      </Group>
    ),
  };

  return (
    <>
      <PanelHead title={def.label} onBack={onBack} />
      {content[s.type]}
      <Group title="Acomodo">
        <div className="grid grid-cols-2 gap-2.5">
          {Object.entries(def.layouts).map(([key, label]) => (
            <button
              key={key}
              aria-pressed={s.layout === key}
              onClick={() => set({ layout: key })}
              className={`text-left rounded-md overflow-hidden border-2 ${s.layout === key ? 'border-bizly-green' : 'border-black/10 hover:border-black/40'}`}
            >
              <SectionThumb type={s.type} layout={key} accent={api.draft.primaryColor} />
              <span className="block px-2.5 py-2 text-[13px] font-medium border-t border-black/10">{label}</span>
            </button>
          ))}
        </div>
      </Group>
      <Group title="Color de fondo">
        <Segments options={TONES} value={s.tone || 'base'} onChange={(tone) => set({ tone: tone === 'base' ? undefined : tone })} />
      </Group>
      {!['portada', 'banner'].includes(s.type) && (
        <More label="Más ajustes">
          <Group title="Encabezado de esta sección">
            <Segments
              options={{ auto: { label: 'El de la tienda' }, ...HEADS }}
              value={s.head || 'auto'}
              onChange={(head) => set({ head: head === 'auto' ? undefined : head })}
            />
          </Group>
        </More>
      )}
      <div className="p-5 flex gap-2">
        <button
          onClick={() => {
            const copy = { ...s, id: newSection(s.type).id, imageId: undefined, auto: undefined };
            const at = sections.findIndex((x) => x.id === s.id);
            api.setStudio({ sections: [...sections.slice(0, at + 1), copy, ...sections.slice(at + 1)] });
            onOpen(copy.id);
          }}
          className="flex-1 py-2.5 border border-black/20 rounded-md text-sm font-medium"
        >
          Duplicar
        </button>
        <button
          onClick={() => {
            api.setStudio({ sections: sections.filter((x) => x.id !== s.id) });
            onBack();
            onRemoved();
          }}
          className="flex-1 py-2.5 border border-red-300 text-red-700 rounded-md text-sm font-medium"
        >
          Quitar sección
        </button>
      </div>
    </>
  );
}

/** Lista editable de pares título y texto (puntos, preguntas). */
function Pairs({
  items,
  max,
  labels,
  add,
  onChange,
}: {
  items: [string, string][];
  max: number;
  labels: [string, string];
  add: string;
  onChange: (items: [string, string][], key?: string) => void;
}) {
  const edit = (i: number, at: 0 | 1, value: string) =>
    onChange(
      items.map((x, j) => (j === i ? (at === 0 ? [value, x[1]] : [x[0], value]) : x)),
      `${i}-${at}`,
    );
  return (
    <div className="mt-4">
      {items.map(([a, b], i) => (
        <div key={i} className="border border-black/15 rounded-md p-3 mb-3">
          <Text label={labels[0]} value={a} max={90} onChange={(v) => edit(i, 0, v)} />
          <Text label={labels[1]} value={b} max={400} rows={2} onChange={(v) => edit(i, 1, v)} />
          <button onClick={() => onChange(items.filter((_, j) => j !== i))} className="text-sm text-red-700 font-medium py-1">
            Quitar
          </button>
        </div>
      ))}
      {items.length < max && (
        <button onClick={() => onChange([...items, ['', '']])} className="text-[15px] font-semibold text-bizly-green py-2">
          {add}
        </button>
      )}
    </div>
  );
}

function GalleryFields({ api, title, onTitle }: { api: StudioApi; title?: string; onTitle: (t: string) => void }) {
  const gallery = api.draft.content.gallery || [];
  return (
    <Group title={`Fotos (hasta ${MAX_GALLERY})`}>
      <Text label="Título" value={title} max={60} placeholder="Conócenos" onChange={onTitle} />
      {gallery.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          {gallery.map((g) => (
            <div key={g.id} className="relative">
              <img src={g.url} alt="" className="w-full aspect-square object-cover rounded-md" />
              <button
                aria-label="Quitar foto"
                onClick={() => api.setContent({ gallery: gallery.filter((x) => x.id !== g.id) })}
                className="absolute top-1 right-1 w-8 h-8 rounded-full bg-white shadow flex items-center justify-center"
              >
                <Glyph name="close" size={14} />
              </button>
            </div>
          ))}
        </div>
      )}
      {gallery.length < MAX_GALLERY && (
        <ImageUploader
          key={gallery.length}
          kind="covers"
          label="Agregar foto"
          onUploaded={(r) => api.setContent({ gallery: [...gallery, { url: r.url, id: r.cloudinaryId }] })}
        />
      )}
    </Group>
  );
}
