import { ReactNode, useEffect, useRef } from 'react';

/** Ventana de aviso. Se cierra con Escape o tocando fuera. */
export default function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab' || !box.current) return;
      // El teclado no debe salirse a lo que está detrás.
      const items = [...box.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')];
      const edge = e.shiftKey ? items[0] : items[items.length - 1];
      if (document.activeElement === edge || document.activeElement === box.current) {
        if (document.activeElement === box.current && !e.shiftKey) return;
        e.preventDefault();
        (e.shiftKey ? items[items.length - 1] : items[0])?.focus();
      }
    }
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      before?.focus?.();
    };
  }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div
        ref={box}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative bg-white text-bizly-ink rounded-lg p-6 w-full max-w-sm max-h-full overflow-y-auto outline-none"
      >
        <h2 className="font-heading text-xl font-bold leading-tight">{title}</h2>
        {children}
      </div>
    </div>
  );
}

export const dialogMain = 'block w-full py-3 rounded-md bg-bizly-green text-white font-semibold text-center disabled:opacity-60';
export const dialogOther = 'block w-full py-3 rounded-md border border-black/20 font-medium text-center text-[15px]';
export const dialogPlain = 'block w-full py-3 font-medium text-center text-[15px]';
