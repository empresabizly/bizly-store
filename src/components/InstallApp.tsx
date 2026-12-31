import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Device, PLAY_URL, install, useInstall } from '../utils/install';

const BUTTON = 'inline-flex items-center justify-center min-h-[52px] px-7 py-3 rounded-lg font-heading font-semibold text-center';

export const INSTALL_STEPS: Record<Device, { label: string; steps: string[] }> = {
  android: {
    label: 'Android',
    steps: ['Abre esta página en Chrome o Brave.', 'Toca los tres puntos del navegador.', 'Elige "Instalar app" o "Agregar a la pantalla principal" y confirma.'],
  },
  iphone: {
    label: 'iPhone',
    steps: ['Abre esta página en Safari.', 'Toca Compartir, el cuadro con la flecha hacia arriba.', 'Baja, elige "Agregar a inicio" y toca Agregar.', 'Ábrela y entra con tu correo la primera vez.'],
  },
  computadora: {
    label: 'Computadora',
    steps: ['Abre esta página en Chrome o Edge.', 'Toca el ícono de instalar al final de la barra de direcciones.', 'Confirma con Instalar.'],
  },
};

export function Steps({ device }: { device: Device }) {
  return (
    <ol className="space-y-3">
      {INSTALL_STEPS[device].steps.map((s, i) => (
        <li key={s} className="flex gap-3.5">
          <span aria-hidden className="w-7 h-7 shrink-0 rounded-full border-2 border-current grid place-items-center text-sm font-bold">{i + 1}</span>
          <span className="pt-0.5">{s}</span>
        </li>
      ))}
    </ol>
  );
}

/** Lo que toca hacer en este aparato: el botón de instalar si se puede, o los pasos. */
export function InstallAction({ tone = 'lime' }: { tone?: 'lime' | 'dark' }) {
  const app = useInstall();
  const look = tone === 'lime' ? 'bg-bizly-lime text-bizly-dark' : 'bg-bizly-dark text-white';
  if (!app) return <div className="min-h-[52px]" />;
  if (app.installed)
    return (
      <p role="status" className="font-heading font-semibold text-lg">
        {app.open ? 'Ya estás usando la app.' : 'Ya la tienes instalada. Búscala en tu pantalla de inicio.'}
      </p>
    );
  if (PLAY_URL && app.device === 'android')
    return <a href={PLAY_URL} className={`${BUTTON} ${look} w-full sm:w-auto`}>Descargar en Google Play</a>;
  if (app.insideApp)
    return (
      <div className="space-y-4">
        <p>Esta página se abrió dentro de otra app y desde aquí no se puede instalar.</p>
        {app.device === 'android' ? (
          <a href={`intent://${window.location.host}/app#Intent;scheme=https;package=com.android.chrome;end`} className={`${BUTTON} ${look} w-full sm:w-auto`}>
            Abrir en Chrome
          </a>
        ) : (
          <p className="font-semibold">Toca los tres puntos y elige "Abrir en Safari" o "Abrir en el navegador".</p>
        )}
      </div>
    );
  if (app.canInstall)
    return (
      <button onClick={install} className={`${BUTTON} ${look} w-full sm:w-auto`}>
        {app.device === 'computadora' ? 'Instalar en esta computadora' : 'Instalar la app'}
      </button>
    );
  return app.device === 'computadora' ? null : <Steps device={app.device} />;
}

const LATER = 'bizly-app-aviso';

/** Aviso del panel. "Ahora no" lo guarda una semana; instalada, ya no sale. */
export function InstallCard({ always }: { always?: boolean }) {
  const app = useInstall();
  const [hidden, setHidden] = useState(() => {
    try {
      return !always && Number(localStorage.getItem(LATER) || 0) > Date.now();
    } catch {
      return false;
    }
  });
  const [help, setHelp] = useState(false);
  if (!app || app.installed || hidden) return null;
  const direct = app.canInstall && app.device !== 'computadora' && !PLAY_URL;

  function later() {
    try {
      localStorage.setItem(LATER, String(Date.now() + 7 * 86400000));
    } catch {
      // Volverá a salir la próxima vez.
    }
    setHidden(true);
  }

  return (
    <section aria-label="Instala la app" className="bg-bizly-lime text-bizly-dark rounded-xl p-5 sm:p-7">
      <div className="sm:flex items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <img src="/icon-app-192.png" alt="" width={56} height={56} className="w-14 h-14 rounded-[14px] shrink-0" />
          <div>
            <h2 className="font-heading text-lg font-bold leading-tight">Pon Bizly Store en tu celular</h2>
            <p className="text-[15px] mt-1 leading-snug">Entra a tus pedidos con un toque, sin buscar la página.</p>
          </div>
        </div>
        <div className="mt-4 sm:mt-0 flex items-center gap-5 shrink-0">
          {direct ? (
            <button onClick={install} className="flex-1 sm:flex-none min-h-[48px] px-6 rounded-lg bg-bizly-dark text-white font-heading font-semibold">Instalar</button>
          ) : app.device === 'computadora' || app.insideApp || PLAY_URL ? (
            <Link to="/app" className="flex-1 sm:flex-none min-h-[48px] px-6 rounded-lg bg-bizly-dark text-white font-heading font-semibold grid place-items-center">Instalar</Link>
          ) : (
            <button onClick={() => setHelp(!help)} aria-expanded={help} className="flex-1 sm:flex-none min-h-[48px] px-6 rounded-lg bg-bizly-dark text-white font-heading font-semibold">
              {help ? 'Ocultar pasos' : 'Instalar'}
            </button>
          )}
          {!always && <button onClick={later} className="min-h-[48px] font-medium underline underline-offset-4">Ahora no</button>}
        </div>
      </div>
      {help && <div className="mt-5 pt-5 border-t border-bizly-dark/20 font-medium"><Steps device={app.device} /></div>}
    </section>
  );
}
