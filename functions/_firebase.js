// Acceso a Firebase desde las funciones de Cloudflare, sin instalar nada.

const PROJECT = 'bizly-store';
// Clave web de Firebase: es pública (la misma de src/firebase/config.ts).
const FIREBASE_API_KEY = 'AIzaSyCM2z5slUjr8vyEPwASzT7pArS0unQyYvE';
const ROOT = `projects/${PROJECT}/databases/(default)/documents`;
const API = `https://firestore.googleapis.com/v1/${ROOT}`;

export function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

/** Le pregunta a Firebase de quién es la sesión. Devuelve { uid, email } o null. */
export async function getUser(request) {
  const idToken = (request.headers.get('Authorization') || '').replace(/^Bearer /, '');
  if (!idToken) return null;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return null;
  const user = (await res.json()).users?.[0];
  return user ? { uid: user.localId, email: user.email } : null;
}

// ---------- Permiso del servidor (cuenta de servicio) ----------

const b64url = (data) =>
  btoa(typeof data === 'string' ? data : String.fromCharCode(...new Uint8Array(data)))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');

export function serviceAccount(env) {
  try {
    const key = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || '');
    return key.client_email && key.private_key ? key : null;
  } catch {
    return null;
  }
}

/** Cambia la clave de la cuenta de servicio por un permiso temporal de Google. */
export async function serverToken(env) {
  const account = serviceAccount(env);
  if (!account) throw new Error('Falta FIREBASE_SERVICE_ACCOUNT o está incompleta.');
  const pem = account.private_key.replace(/-----[^-]+-----|\\n|\s/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const claim = {
    iss: account.client_email,
    scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  };
  const unsigned = `${b64url('{"alg":"RS256","typ":"JWT"}')}.${b64url(JSON.stringify(claim))}`;
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned));
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${unsigned}.${b64url(signature)}`,
    }).toString(),
  });
  if (!res.ok) throw new Error(`Google no aceptó la cuenta de servicio (${res.status}).`);
  return (await res.json()).access_token;
}

// ---------- Firestore ----------

function encode(v) {
  if (typeof v === 'boolean') return { booleanValue: v };
  if (Number.isInteger(v)) return { integerValue: String(v) };
  if (typeof v === 'number') return { doubleValue: v };
  return { stringValue: String(v) };
}
const fields = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, encode(v)]));
const name = (path) => `${ROOT}/${path}`;

/** Lee un documento con campos sencillos: { data, updateTime }, o null si no existe. */
export async function readDoc(path, token) {
  const res = await fetch(`${API}/${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`No se pudo leer ${path} (${res.status}).`);
  const doc = await res.json();
  const data = {};
  for (const [k, v] of Object.entries(doc.fields || {})) {
    if ('integerValue' in v) data[k] = Number(v.integerValue);
    else if ('stringValue' in v || 'doubleValue' in v || 'booleanValue' in v) data[k] = v.stringValue ?? v.doubleValue ?? v.booleanValue;
  }
  return { data, updateTime: doc.updateTime };
}

export const create = (path, data) => ({ update: { name: name(path), fields: fields(data) }, currentDocument: { exists: false } });
export const update = (path, data, updateTime) => ({
  update: { name: name(path), fields: fields(data) },
  updateMask: { fieldPaths: Object.keys(data) },
  currentDocument: updateTime ? { updateTime } : { exists: true },
});
export const remove = (path) => ({ delete: name(path) });

/**
 * Guarda todo o nada. Devuelve false si alguien cambió los datos en medio (hay
 * que volver a leer), y lanza un error si falló por otra cosa.
 */
export async function commit(writes, token) {
  const res = await fetch(`${API}:commit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ writes }),
  });
  if (res.ok) return true;
  const status = (await res.json().catch(() => ({}))).error?.status;
  if (['ALREADY_EXISTS', 'FAILED_PRECONDITION', 'ABORTED'].includes(status)) return false;
  throw new Error(`No se pudo guardar (${res.status} ${status || ''}).`);
}
