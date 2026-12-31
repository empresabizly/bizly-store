/**
 * Texto comparable de un objeto: mismos datos = mismo texto.
 * Firestore regresa las llaves en otro orden y sin los campos vacíos, así que
 * comparar con JSON.stringify a secas marca cambios que no existen.
 */
export function fingerprint(value: unknown): string {
  const sort = (v: any): any =>
    Array.isArray(v)
      ? v.map(sort)
      : v && typeof v === 'object'
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sort(v[k])]))
      : v;
  return JSON.stringify(sort(value)) ?? '';
}
