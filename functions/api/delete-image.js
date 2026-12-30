// Cloudflare Pages Function: borra una imagen de Cloudinary de forma permanente.
// Es la versión para Cloudflare de netlify/functions/delete-image.js.
// Variables necesarias (Cloudflare Pages -> Settings -> Variables and Secrets):
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET

// Clave web de Firebase: es pública (la misma de src/firebase/config.ts).
const FIREBASE_API_KEY = 'AIzaSyCM2z5slUjr8vyEPwASzT7pArS0unQyYvE';

// Le pregunta a Firebase de quién es la sesión. Devuelve el id del usuario o null.
async function getUserId(authorization) {
  const idToken = (authorization || '').replace(/^Bearer /, '');
  if (!idToken) return null;
  const res = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });
  if (!res.ok) return null;
  const data = await res.json();
  return data.users?.[0]?.localId || null;
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), { status, headers: { 'Content-Type': 'application/json' } });
}

async function sha1Hex(text) {
  const data = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-1', data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  let publicId;
  try {
    ({ publicId } = await request.json());
  } catch {
    return json({ error: 'Cuerpo inválido.' }, 400);
  }
  if (!publicId || typeof publicId !== 'string') return json({ error: 'Falta publicId.' }, 400);

  // Cada quien solo borra lo suyo: sus fotos viven en bizly/users/{su id}/...
  const uid = await getUserId(request.headers.get('Authorization')).catch(() => null);
  if (!uid) return json({ error: 'Inicia sesión.' }, 401);
  if (!publicId.startsWith(`bizly/users/${uid}/`)) return json({ error: 'Esa imagen no es tuya.' }, 403);

  const { CLOUDINARY_CLOUD_NAME: cloudName, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = env;
  if (!cloudName || !apiKey || !apiSecret) {
    return json({ error: 'Cloudinary no está configurado en el servidor (faltan variables de entorno).' }, 500);
  }

  try {
    const timestamp = Math.floor(Date.now() / 1000);
    const signature = await sha1Hex(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`);
    const params = new URLSearchParams({ public_id: publicId, timestamp: String(timestamp), api_key: apiKey, signature });
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });
    return json(await res.json());
  } catch {
    return json({ error: 'No se pudo borrar la imagen.' }, 500);
  }
}
