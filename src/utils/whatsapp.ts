/**
 * Deja un número listo para wa.me. La gente lo escribe como "33 1234 5678",
 * "+52 1 33…", etc.; wa.me solo acepta dígitos con código de país.
 * Diez dígitos se toman como número de México.
 */
export function waNumber(raw?: string): string {
  let n = (raw || '').replace(/\D/g, '').replace(/^00/, '');
  if (n.length === 13 && n.startsWith('521')) n = `52${n.slice(3)}`;
  return n.length === 10 ? `52${n}` : n;
}

export function waLink(raw?: string, message?: string): string {
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${waNumber(raw)}${text}`;
}

/** Abre WhatsApp aunque el navegador (Safari sobre todo) bloquee la pestaña nueva. */
export function openWhatsApp(raw: string | undefined, message: string) {
  const url = waLink(raw, message);
  const win = window.open(url, '_blank');
  if (!win) window.location.href = url;
}

export function storeAddress(slug: string): string {
  return `${window.location.host}/tienda/${slug}`;
}
