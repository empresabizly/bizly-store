/**
 * Medición propia, sin servicios de paga ni cookies: un documento por día
 * (metrics/2026-12-31) con contadores. Cada paso cuenta una vez por navegador, así
 * que una visita cuesta una escritura. Nunca se guarda quién es la persona.
 */
export const STEPS = [
  'visita', 'ver_ejemplo', 'clic_crear', 'registro', 'tienda', 'primer_producto', 'activada', 'compartio', 'ver_planes', 'elegir_plan', 'prueba',
] as const;
export type Step = (typeof STEPS)[number];

const KEY = 'bizly-pasos';

/** Día de México: el corte del administrador coincide con su reloj. */
export function today(now = Date.now()): string {
  return new Date(now - 6 * 3600000).toISOString().slice(0, 10);
}

export function track(step: Step) {
  try {
    const done: string[] = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (done.includes(step)) return;
    localStorage.setItem(KEY, JSON.stringify([...done, step]));
  } catch {
    return; // sin almacenamiento no hay forma de no contar doble
  }
  if (navigator.webdriver) return;
  // Firestore se carga aparte para no hacer pesada la portada, y nunca estorba si falla.
  Promise.all([import('firebase/firestore'), import('../firebase/config')])
    .then(([{ doc, increment, setDoc }, { db }]) => setDoc(doc(db, 'metrics', today()), { [step]: increment(1) }, { merge: true }))
    .catch(() => {});
}
