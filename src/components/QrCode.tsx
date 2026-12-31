import { useMemo } from 'react';
import qrcode from 'qrcode-generator';

const MARGIN = 4;

function matrix(text: string) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  return qr;
}

function draw(text: string): { path: string; size: number } {
  const qr = matrix(text);
  const count = qr.getModuleCount();
  let path = '';
  for (let r = 0; r < count; r++)
    for (let c = 0; c < count; c++) if (qr.isDark(r, c)) path += `M${c + MARGIN} ${r + MARGIN}h1v1h-1z`;
  return { path, size: count + MARGIN * 2 };
}

export default function QrCode({ text, className, label = 'Código QR de tu tienda' }: { text: string; className?: string; label?: string }) {
  const { path, size } = useMemo(() => draw(text), [text]);
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} shapeRendering="crispEdges" className={className}>
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}

/** Descarga un cartel listo para imprimir: nombre, código y enlace. */
export function downloadQrPoster(text: string, name: string, address: string) {
  const { path, size } = draw(text);
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 1600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1200, 1600);
  ctx.fillStyle = '#000';
  ctx.textAlign = 'center';

  const fit = (content: string, weight: number, max: number, y: number) => {
    let px = max;
    do {
      ctx.font = `${weight} ${px}px Poppins, Arial, sans-serif`;
      px -= 2;
    } while (ctx.measureText(content).width > 1040 && px > 24);
    ctx.fillText(content, 600, y);
  };
  fit(name, 700, 96, 210);
  fit('Escanea y compra en línea', 500, 48, 300);
  fit(address, 600, 48, 1480);

  ctx.save();
  ctx.translate(120, 380);
  ctx.scale(960 / size, 960 / size);
  ctx.fill(new Path2D(path));
  ctx.restore();

  const a = document.createElement('a');
  a.download = `QR ${name.replace(/[^\p{L}\p{N} ]/gu, '')}.png`;
  a.href = canvas.toDataURL('image/png');
  a.click();
}
