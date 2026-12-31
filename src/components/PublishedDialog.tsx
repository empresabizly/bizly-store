import { useState } from 'react';
import { storeUrl, withoutProtocol } from '../config/site';
import { Business } from '../types';
import Dialog, { dialogMain, dialogOther, dialogPlain } from './Dialog';

/** Confirma que se publicó, y deja ver o compartir la tienda desde ahí mismo. */
export default function PublishedDialog({ business, onClose }: { business: Business; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const url = storeUrl(business);
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Sin permiso de portapapeles: la dirección se puede seleccionar a mano.
    }
  }
  return (
    <Dialog title="Listo, ya se publicó" onClose={onClose}>
      <p className="text-[15px] text-black/70 mt-2">Tus clientes ya ven los cambios en tu tienda:</p>
      <p className="mt-2 font-medium break-all select-all">{withoutProtocol(url)}</p>
      <div className="mt-5 space-y-2">
        <a href={url} target="_blank" rel="noreferrer" className={dialogMain}>
          Ver mi tienda
        </a>
        <div className="grid grid-cols-2 gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(`Conoce la tienda en línea de ${business.name}: ${url}`)}`}
            target="_blank"
            rel="noreferrer"
            className={dialogOther}
          >
            Compartir
          </a>
          <button onClick={copy} className={dialogOther}>
            {copied ? 'Copiado' : 'Copiar enlace'}
          </button>
        </div>
        <button onClick={onClose} className={dialogPlain}>
          Seguir editando
        </button>
      </div>
    </Dialog>
  );
}
