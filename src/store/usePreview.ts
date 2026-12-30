import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Business } from '../types';

/**
 * Vista previa de los editores: la tienda real, dentro de un marco, que recibe
 * los cambios sin guardar. Solo acepta mensajes de este mismo sitio.
 *
 * editor → tienda: bizly-design (borrador), bizly-select (sección), bizly-go (página),
 *                  bizly-top (volver arriba)
 * tienda → editor: bizly-preview-ready, bizly-pick (sección tocada)
 */
export function usePreview(isPreview: boolean, base: string) {
  const [draft, setDraft] = useState<Partial<Business> | null>(null);
  const [selected, setSelected] = useState('');
  const navigate = useNavigate();
  const studio = isPreview && !!draft?.studio?.active;

  useEffect(() => {
    if (!isPreview) return;
    function onMessage(e: MessageEvent) {
      if (e.origin !== window.location.origin) return;
      if (e.data?.type === 'bizly-design') setDraft(e.data.draft);
      if (e.data?.type === 'bizly-go') navigate(`${base}${e.data.path}`);
      if (e.data?.type === 'bizly-top') window.scrollTo(0, 0);
      if (e.data?.type === 'bizly-select') {
        setSelected(e.data.id || '');
        if (e.data.id) {
          // Espera a que la sección exista: puede ser recién agregada.
          setTimeout(() => {
            // scrollIntoView también movería la página del editor, que contiene el marco.
            const section = document.querySelector(`[data-section="${CSS.escape(e.data.id)}"]`);
            const nav = document.querySelector('nav')?.clientHeight || 0;
            if (section) window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - nav, behavior: 'smooth' });
          }, 60);
        }
      }
    }
    window.addEventListener('message', onMessage);
    window.parent.postMessage({ type: 'bizly-preview-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPreview, base]);

  // En Studio, tocar una sección la abre en el editor en vez de seguir el enlace.
  useEffect(() => {
    if (!studio) return;
    function onClick(e: MouseEvent) {
      const section = (e.target as Element).closest?.('[data-section]');
      if (!section) return;
      e.preventDefault();
      e.stopPropagation();
      window.parent.postMessage({ type: 'bizly-pick', id: section.getAttribute('data-section') }, window.location.origin);
    }
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [studio]);

  return { draft, selected };
}
