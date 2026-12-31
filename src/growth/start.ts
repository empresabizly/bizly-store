/** Con qué llegó la persona (diseño que le gustó y quién la invitó). Se usa al crear su tienda. */
const KEY = 'bizly-inicio';
const DAYS = 30;

export interface Start {
  demo?: string;
  invitedBy?: string;
  at?: number;
}

export function readStart(): Start {
  try {
    const s: Start = JSON.parse(localStorage.getItem(KEY) || '{}');
    return s.at && Date.now() - s.at < DAYS * 86400000 ? s : {};
  } catch {
    return {};
  }
}

/** Guarda ?diseno= y ?invita= si vienen en la dirección. */
export function rememberStart(params: URLSearchParams): Start {
  const demo = params.get('diseno') || undefined;
  const invitedBy = params.get('invita') || undefined;
  const before = readStart();
  if (!demo && !invitedBy) return before;
  const next: Start = {
    demo: demo && /^[a-z]{3,20}$/.test(demo) ? demo : before.demo,
    // La primera invitación es la que cuenta.
    invitedBy: before.invitedBy || (invitedBy && /^[a-z0-9-]{3,40}$/.test(invitedBy) ? invitedBy : undefined),
    at: Date.now(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Navegación privada: se pierde al recargar, nada más.
  }
  return next;
}

export function clearStart() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nada que limpiar
  }
}
