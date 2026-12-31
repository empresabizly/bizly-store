import { ReactNode } from 'react';

/** Piezas del editor. Una sola apariencia para todos los paneles. */
export const field =
  'w-full px-3 py-2.5 border border-black/20 rounded-md text-[15px] bg-white focus:outline-none focus:ring-2 focus:ring-bizly-green';

export function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <fieldset className="px-5 py-5 border-b border-black/10 min-w-0">
      {title && <legend className="float-left w-full text-sm font-semibold mb-3">{title}</legend>}
      <div className="clear-both">{children}</div>
    </fieldset>
  );
}

/** Ajustes que casi nadie necesita: cerrados hasta que se piden. */
export function More({ label, children }: { label: string; children: ReactNode }) {
  return (
    <details className="group border-b border-black/10">
      <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer px-5 py-4 flex items-center justify-between font-semibold text-[15px]">
        {label}
        <span className="group-open:rotate-45">
          <Glyph name="plus" size={18} />
        </span>
      </summary>
      <div className="border-t border-black/10 [&>fieldset:last-child]:border-b-0">{children}</div>
    </details>
  );
}

export function Text({ label, value, onChange, max, rows, placeholder }: {
  label: string;
  value?: string;
  onChange: (v: string) => void;
  max: number;
  rows?: number;
  placeholder?: string;
}) {
  const props = { value: value || '', maxLength: max, placeholder, className: field };
  return (
    <label className="block mb-3 last:mb-0">
      <span className="block text-sm text-black/65 mb-1">{label}</span>
      {rows ? (
        <textarea rows={rows} {...props} onChange={(e) => onChange(e.target.value)} />
      ) : (
        <input {...props} onChange={(e) => onChange(e.target.value)} />
      )}
    </label>
  );
}

/** Botones de una sola elección. */
export function Segments<K extends string>({ label, options, value, onChange }: {
  label?: string;
  options: Record<K, { label: string }>;
  value?: K;
  onChange: (v: K) => void;
}) {
  return (
    <div className="mb-4 last:mb-0" role="group" aria-label={label}>
      {label && <p className="text-sm text-black/65 mb-1.5">{label}</p>}
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(options) as K[]).map((k) => (
          <button
            key={k}
            type="button"
            aria-pressed={value === k}
            onClick={() => onChange(k)}
            className={`px-3 py-2 rounded-md border text-sm ${
              value === k ? 'border-bizly-dark bg-bizly-dark text-white font-medium' : 'border-black/20 hover:border-black/50'
            }`}
          >
            {options[k].label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Color({ label, value, onChange, onReset }: { label: string; value: string; onChange: (v: string) => void; onReset?: () => void }) {
  return (
    <div className="flex items-center gap-3 mb-3 last:mb-0">
      <label className="flex-1 flex items-center gap-3 cursor-pointer text-[15px]">
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="w-11 h-11 rounded-md border border-black/20 cursor-pointer shrink-0" />
        {label}
      </label>
      {onReset && (
        <button type="button" onClick={onReset} className="text-sm underline underline-offset-4 py-2">
          Automático
        </button>
      )}
    </div>
  );
}

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  undo: 'M8 5L4 9l4 4M4 9h9a6 6 0 010 12h-3',
  redo: 'M16 5l4 4-4 4M20 9h-9a6 6 0 000 12h3',
  phone: 'M8 3h8v18H8zM11 18h2',
  tablet: 'M5 3h14v18H5zM11 18h2',
  desktop: 'M3 5h18v11H3zM9 20h6M12 16v4',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.5a2.5 2.5 0 100 5 2.5 2.5 0 000-5z',
  hidden: 'M4 4l16 16M9.5 6C15 4.5 21.5 12 21.5 12s-1 2-3 3.8M6 8c-2.3 1.7-3.5 4-3.5 4S6 18.5 12 18.5c1 0 2-.2 2.9-.5',
  drag: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  close: 'M5 5l14 14M19 5L5 19',
  expand: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
};

export function Glyph({ name, size = 20 }: { name: keyof typeof PATHS; size?: number }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={name === 'drag' ? 2.6 : 1.7} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
