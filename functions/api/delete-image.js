// Cloudflare Pages Function: borra una imagen de Cloudinary de forma permanente.
// Es la versión para Cloudflare de netlify/functions/delete-image.js.
// Variables necesarias (Cloudflare Pages -> Settings -> Variables and Secrets):
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
import { getUser, json } from '../_firebase.js';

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
  const uid = (await getUser(request).catch(() => null))?.uid;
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
