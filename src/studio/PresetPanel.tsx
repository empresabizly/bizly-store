import { useEffect } from 'react';
import { fontFamily, loadFonts } from '../config/fonts';
import { PRESETS, applyPreset } from '../config/recipes';
import { StudioApi } from './useStudio';

export default function PresetPanel({ api, onApply }: { api: StudioApi; onApply: (name: string) => void }) {
  useEffect(() => loadFonts(PRESETS.map((p) => p.recipe.style.headingFont)), []);
  return (
    <div className="p-4">
      <p className="text-sm text-black/65 px-1 mb-4">
        Toca uno y míralo en tu tienda. Tus textos y fotos se quedan, y puedes probar todos los que quieras.
      </p>
      <div className="grid grid-cols-2 gap-3">
        {PRESETS.map((p) => (
          <button
            key={p.key}
            aria-pressed={api.draft.studio.preset === p.key}
            onClick={() => {
              api.setStudio(applyPreset(api.draft.studio, p));
              onApply(p.label);
            }}
            className={`text-left rounded-md overflow-hidden border-2 ${
              api.draft.studio.preset === p.key ? 'border-bizly-green' : 'border-black/10 hover:border-black/40'
            }`}
          >
            <img src={`/plantillas/${p.key}.webp`} alt="" width={468} height={912} loading="lazy" className="block w-full aspect-[4/5] object-cover object-top" />
            <span className="block p-3 border-t border-black/10">
              <span className="block text-lg leading-tight" style={{ fontFamily: fontFamily(p.recipe.style.headingFont) }}>
                {p.label}
              </span>
              <span className="block text-[13px] text-black/60 leading-snug mt-1">{p.hint}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
