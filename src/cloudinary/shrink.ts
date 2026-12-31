/**
 * Achica una foto en el teléfono antes de subirla: ahorra datos del dueño y
 * espacio en Cloudinary (una foto de 4 MB queda en unos 300 KB). Si algo no se
 * puede, se sube la original.
 */
const MAX_SIDE = 1600; // la página de producto nunca muestra más de 1100 px

export async function shrinkImage(file: File, maxSide = MAX_SIDE): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const paint = canvas.getContext('2d');
    if (!paint) return file;
    paint.imageSmoothingQuality = 'high';
    paint.drawImage(img, 0, 0, canvas.width, canvas.height);
    const make = (type: string) => new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.84));
    // WEBP conserva los fondos transparentes. Safari no lo crea: ahí las fotos JPG
    // salen en JPG, y lo demás en PNG, para no poner negro lo transparente.
    let small = await make('image/webp');
    if (small?.type !== 'image/webp') small = await make(file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png');
    return small && small.size < file.size ? small : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(url);
  }
}
