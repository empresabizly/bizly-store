import { useEffect } from 'react';
import { textOn } from '../config/design';
import { FONT_LIST, fontFamily, loadFonts } from '../config/fonts';
import { CARDS, HEADS, PALETTES, STYLE_CHOICES, WEIGHTS } from '../config/studio';
import { StudioStyle } from '../types';
import { Color, Group, More, Segments, field } from './controls';
import { StudioApi } from './useStudio';

const headings = Object.keys(FONT_LIST).filter((k) => FONT_LIST[k].kind !== 'texto');
const bodies = Object.keys(FONT_LIST).filter((k) => FONT_LIST[k].kind !== 'titulo');

/** Identidad visual de toda la tienda. */
export default function StylePanel({ api, sample }: { api: StudioApi; sample: string }) {
  const { studio, primaryColor } = api.draft;
  const { style } = studio;
  useEffect(() => loadFonts(headings), []);

  const choice = <K extends keyof typeof STYLE_CHOICES>(key: K, label: string) => (
    <Segments
      label={label}
      options={STYLE_CHOICES[key] as Record<string, { label: string }>}
      value={style[key] as string}
      onChange={(v) => api.setStyle({ [key]: v } as Partial<StudioStyle>)}
    />
  );

  return (
    <>
      <Group title="Paleta">
        <div className="grid grid-cols-4 gap-2 mb-5">
          {PALETTES.map((p) => {
            const on = primaryColor === p.accent && style.background === p.background;
            return (
              <button
                key={p.name}
                aria-pressed={on}
                onClick={() =>
                  api.change((d) => ({
                    ...d,
                    primaryColor: p.accent,
                    studio: { ...d.studio, style: { ...d.studio.style, background: p.background, dark: p.dark, ink: undefined } },
                  }))
                }
                className="text-left"
              >
                <span className={`flex h-12 rounded-md overflow-hidden border-2 ${on ? 'border-bizly-green' : 'border-black/15'}`}>
                  <span className="flex-[2]" style={{ backgroundColor: p.background }} />
                  <span className="flex-1" style={{ backgroundColor: p.accent }} />
                  <span className="flex-1" style={{ backgroundColor: p.dark }} />
                </span>
                <span className="block text-[13px] mt-1">{p.name}</span>
              </button>
            );
          })}
        </div>
        <Color label="Color de tu marca" value={primaryColor} onChange={(v) => api.change((d) => ({ ...d, primaryColor: v }), 'marca')} />
      </Group>

      <Group title="Letra de los títulos">
        <div className="grid grid-cols-2 gap-2 mb-4">
          {headings.map((k) => (
            <button
              key={k}
              aria-pressed={style.headingFont === k}
              onClick={() => api.setStyle({ headingFont: k })}
              className={`text-left px-3 py-2.5 rounded-md border-2 min-w-0 ${style.headingFont === k ? 'border-bizly-green' : 'border-black/10 hover:border-black/40'}`}
            >
              <span className="block text-xl leading-tight truncate" style={{ fontFamily: fontFamily(k) }}>
                {sample}
              </span>
              <span className="block text-[13px] text-black/60 mt-0.5">{FONT_LIST[k].label}</span>
            </button>
          ))}
        </div>
        {choice('titleSize', 'Tamaño')}
      </Group>

      <Group title="Productos">
        <Segments label="Tarjeta" options={CARDS} value={studio.card} onChange={(card) => api.setStudio({ card })} />
        {choice('photo', 'Forma de las fotos')}
      </Group>

      <More label="Más ajustes">
        <Group title="Más colores">
          <Color label="Fondo" value={style.background} onChange={(background) => api.setStyle({ background }, 'fondo')} />
          <Color label="Secciones oscuras" value={style.dark || '#16171B'} onChange={(dark) => api.setStyle({ dark }, 'oscuro')} />
          <Color
            label="Texto"
            value={style.ink || textOn(style.background)}
            onChange={(ink) => api.setStyle({ ink }, 'texto')}
            onReset={style.ink ? () => api.setStyle({ ink: undefined }) : undefined}
          />
          <p className="text-sm text-black/65 mt-3">Si una combinación no se lee bien, la tienda ajusta el tono sola.</p>
        </Group>
        <Group title="Más de la letra">
          <label className="block mb-4">
            <span className="block text-sm text-black/65 mb-1">Letra de los textos</span>
            <select value={style.bodyFont} onChange={(e) => api.setStyle({ bodyFont: e.target.value })} className={field}>
              {bodies.map((k) => (
                <option key={k} value={k}>
                  {FONT_LIST[k].label}
                </option>
              ))}
            </select>
          </label>
          <Segments
            label="Grosor de los títulos"
            options={WEIGHTS as unknown as Record<string, { label: string }>}
            value={String(style.headingWeight)}
            onChange={(v) => api.setStyle({ headingWeight: Number(v) })}
          />
          <Segments label="Encabezado de las secciones" options={HEADS} value={studio.head} onChange={(head) => api.setStudio({ head })} />
        </Group>
        <Group title="Espacio y formas">
          {choice('spacing', 'Espacio entre secciones')}
          {choice('corners', 'Esquinas')}
          {choice('borders', 'Bordes de las tarjetas')}
          {choice('shadow', 'Sombra')}
          {choice('photoEffect', 'Efecto de las fotos')}
          {choice('motion', 'Movimiento al bajar')}
        </Group>

        <Group title="Botones">
          {choice('buttons', 'Forma')}
          {choice('buttonFill', 'Botón principal')}
        </Group>
      </More>
    </>
  );
}
