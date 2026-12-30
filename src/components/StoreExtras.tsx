import { StoreDesign } from '../types';

export function StoreBanner({
  banner,
  accent,
  buttonRadiusClass,
  onClick,
}: {
  banner: NonNullable<StoreDesign['banner']>;
  accent: string;
  buttonRadiusClass: string;
  onClick: () => void;
}) {
  const hasImage = !!banner.imageUrl;
  return (
    <section className="max-w-3xl mx-auto px-6 pt-8">
      <div
        className="relative overflow-hidden rounded-2xl min-h-[180px] flex items-end p-6 sm:p-8"
        style={hasImage ? { color: '#fff' } : { backgroundColor: accent, color: 'var(--accent-on)' }}
      >
        {hasImage && (
          <>
            <img src={banner.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          </>
        )}
        <div className="relative">
          {banner.title && <h2 className="text-2xl sm:text-3xl font-bold leading-tight">{banner.title}</h2>}
          {banner.text && <p className="mt-1.5 text-sm opacity-90 max-w-md">{banner.text}</p>}
          {banner.button && (
            <button
              onClick={onClick}
              className={`mt-4 px-5 py-2 text-sm font-semibold ${buttonRadiusClass}`}
              style={{ backgroundColor: '#fff', color: '#16171B' }}
            >
              {banner.button}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

export function StoreGallery({ images, businessName }: { images: { url: string; id: string }[]; businessName: string }) {
  return (
    <section className="max-w-3xl mx-auto px-6 pb-10">
      <h2 className="text-lg font-bold mb-4">Conócenos</h2>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {images.map((img, i) => (
          <img
            key={img.id}
            src={img.url}
            alt={`${businessName}, foto ${i + 1}`}
            loading="lazy"
            className="w-full aspect-square object-cover rounded-xl"
          />
        ))}
      </div>
    </section>
  );
}

export function StoreFaq({ items }: { items: { q: string; a: string }[] }) {
  return (
    <section className="max-w-3xl mx-auto px-6 pb-10">
      <h2 className="text-lg font-bold mb-4">Preguntas frecuentes</h2>
      <div className="bg-white rounded-2xl shadow-sm px-5">
        {items.map((item, i) => (
          <details key={i} className={`py-4 ${i > 0 ? 'border-t' : ''}`}>
            <summary className="cursor-pointer text-sm font-semibold">{item.q}</summary>
            <p className="mt-2 text-sm text-black/60 leading-relaxed whitespace-pre-line">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
