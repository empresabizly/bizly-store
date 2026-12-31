import { useState } from 'react';
import { Link } from 'react-router-dom';
import { renewalFor } from '../growth/renewal';
import { Business } from '../types';

const KEY = 'bizly-renovar';

/** Recordatorio de renovación, en todo el panel. Con más de 3 días se puede cerrar por hoy; después ya no. */
export default function RenewalBar({ business }: { business: Business }) {
  const today = `${business.id}|${new Date().toDateString()}`;
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(KEY) === today;
    } catch {
      return false;
    }
  });
  const r = renewalFor(business);
  if (!r || (closed && r.level === 'aviso')) return null;

  function close() {
    try {
      localStorage.setItem(KEY, today);
    } catch {
      // Se cierra solo en esta pantalla.
    }
    setClosed(true);
  }

  return (
    <aside aria-label="Tu plan" className={r.level === 'aviso' ? 'bg-amber-100 text-amber-950' : 'bg-bizly-dark text-white'}>
      <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 sm:flex items-center justify-between gap-8">
        <div>
          <p className="font-heading font-semibold">{r.title}</p>
          <p className={`text-[15px] mt-0.5 max-w-2xl ${r.level === 'aviso' ? '' : 'text-white/80'}`}>{r.text}</p>
        </div>
        <div className="mt-3 sm:mt-0 flex items-center gap-5 shrink-0">
          <Link
            to={`/dashboard/plan?renovar=${business.plan}`}
            className={`min-h-[44px] px-5 rounded-lg grid place-items-center font-semibold ${r.level === 'aviso' ? 'bg-bizly-dark text-white' : 'bg-bizly-lime text-bizly-dark'}`}
          >
            {r.action}
          </Link>
          {r.level === 'aviso' && <button onClick={close} className="min-h-[44px] text-[15px] font-medium underline underline-offset-4">Recordarme mañana</button>}
        </div>
      </div>
    </aside>
  );
}
