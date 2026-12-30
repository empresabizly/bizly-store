import { auth } from '../firebase/config';

/**
 * Pide al servidor que borre permanentemente una imagen de Cloudinary.
 * Funciona en Cloudflare Pages (/api/delete-image) y en Netlify
 * (/.netlify/functions/delete-image): prueba la primera y, si esa ruta no
 * existe en el hosting actual, usa la segunda.
 *
 * Es "best effort": si falla, no rompe nada — la referencia en Firestore ya
 * se quitó, así que la imagen deja de mostrarse aunque el archivo tarde en
 * borrarse (o no se borre) del lado de Cloudinary.
 */
async function callEndpoint(url: string, publicId: string): Promise<boolean> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // El servidor comprueba quién eres: solo puedes borrar tus propias imágenes.
      Authorization: `Bearer ${(await auth.currentUser?.getIdToken()) || ''}`,
    },
    body: JSON.stringify({ publicId }),
  });
  const type = res.headers.get('content-type') || '';
  if (!type.includes('json')) return false; // esa ruta no es una función en este hosting
  return true;
}

export async function deleteCloudinaryImage(cloudinaryId?: string): Promise<void> {
  if (!cloudinaryId) return;
  try {
    const ok = await callEndpoint('/api/delete-image', cloudinaryId);
    if (!ok) await callEndpoint('/.netlify/functions/delete-image', cloudinaryId);
  } catch {
    // Silencioso a propósito — ver comentario arriba.
  }
}
