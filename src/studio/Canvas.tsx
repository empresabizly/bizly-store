import { RefObject, useEffect, useRef, useState } from 'react';

export type Device = 'celular' | 'tablet' | 'computadora';
export const DEVICES: Record<Device, { label: string; width: number; height?: number }> = {
  celular: { label: 'Teléfono', width: 390, height: 844 },
  tablet: { label: 'Tablet', width: 820, height: 1180 },
  computadora: { label: 'Computadora', width: 1440 },
};

/** Dibuja la tienda al ancho real de cada aparato y la reduce para que quepa en el espacio libre. */
export default function Canvas({ device, src, frame }: { device: Device; src: string; frame: RefObject<HTMLIFrameElement> }) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    if (!box.current) return;
    const observer = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width, h: e.contentRect.height }));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const { width, height } = DEVICES[device];
  const scale = Math.min(1, size.w / width);
  const visible = Math.min(size.h, height ? height * scale : size.h);
  return (
    <div ref={box} className="w-full h-full flex justify-center overflow-hidden">
      <div className="relative bg-white shadow-[0_0_0_1px_rgba(0,0,0,.12)] overflow-hidden shrink-0" style={{ width: width * scale, height: visible }}>
        <iframe
          ref={frame}
          title="Vista previa de tu tienda"
          src={src}
          className="block bg-white"
          style={{ width, height: scale ? visible / scale : 0, transform: `scale(${scale})`, transformOrigin: 'top left' }}
        />
      </div>
    </div>
  );
}
