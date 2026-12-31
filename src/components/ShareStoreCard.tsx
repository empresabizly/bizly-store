import { useState } from 'react';
import { Business } from '../types';
import { storeUrl, withoutProtocol } from '../config/site';
import { track } from '../growth/metrics';
import QrCode, { downloadQrPoster } from './QrCode';

/** El enlace de la tienda, listo para compartir. */
export default function ShareStoreCard({ business }: { business: Business }) {
  const [copied, setCopied] = useState(false);
  const url = storeUrl(business);
  const address = withoutProtocol(url);
  const message = `Conoce la tienda en línea de ${business.name}: ${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      track('compartio');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso de portapapeles: el enlace se puede seleccionar a mano.
    }
  }

  const action = 'px-4 py-2.5 rounded-lg border border-black/15 text-sm font-medium hover:bg-black/[0.03]';
  return (
    <section className="bg-white border border-black/10 rounded-xl p-5 sm:p-7 flex flex-col sm:flex-row gap-7">
      <div className="flex-1 min-w-0">
        <h2 className="font-heading text-lg font-semibold">El enlace de tu tienda</h2>
        <p className="text-sm text-black/60 mt-1">Ponlo en tu Instagram, mándalo por WhatsApp o imprime el código.</p>
        <div className="flex items-center gap-2 mt-5 border border-black/15 rounded-lg pl-4 pr-1.5 py-1.5">
          <a href={url} target="_blank" rel="noreferrer" className="flex-1 min-w-0 truncate font-medium select-all">
            {address}
          </a>
          <button onClick={copy} className="shrink-0 px-4 py-2 rounded-md bg-bizly-green text-white text-sm font-semibold">
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" onClick={() => track('compartio')} className={action}>
            Mandar por WhatsApp
          </a>
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`}
            target="_blank"
            rel="noreferrer"
            className={action}
          >
            Publicar en Facebook
          </a>
          {typeof navigator !== 'undefined' && !!navigator.share && (
            <button onClick={() => navigator.share({ title: business.name, text: message, url }).catch(() => {})} className={action}>
              Más opciones
            </button>
          )}
        </div>
      </div>
      <div className="flex sm:flex-col items-center gap-4 sm:gap-2 shrink-0">
        <QrCode text={url} className="w-28 h-28 sm:w-32 sm:h-32 border border-black/10 rounded-lg" />
        <button onClick={() => downloadQrPoster(url, business.name, address)} className="text-sm font-semibold text-bizly-green">
          Descargar para imprimir
        </button>
      </div>
    </section>
  );
}
