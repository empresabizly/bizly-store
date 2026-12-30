import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as any).standalone === true
  );
}

function isIos(): boolean {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export default function InstallBanner({
  slug,
  businessName,
  accent,
}: {
  slug: string;
  businessName: string;
  accent: string;
}) {
  const dismissKey = `bizly-install-dismissed-${slug}`;
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => localStorage.getItem(dismissKey) === '1');
  const [showIosHelp, setShowIosHelp] = useState(false);
  const ios = isIos();

  useEffect(() => {
    function onPrompt(e: Event) {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    }
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  function dismiss() {
    localStorage.setItem(dismissKey, '1');
    setDismissed(true);
  }

  async function handleInstall() {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === 'accepted') dismiss();
    setDeferredPrompt(null);
  }

  // No mostrar si ya está instalada, si la cerraron, o si el navegador no
  // permite instalar (Android sin evento todavía, y que no sea iPhone/iPad).
  if (dismissed || isStandalone()) return null;
  if (!deferredPrompt && !ios) return null;

  return (
    <div className="max-w-3xl mx-auto px-6 pt-4">
      <div className="bg-white rounded-2xl shadow-sm border border-black/5 p-4">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-lg shrink-0"
            style={{ backgroundColor: accent }}
          >
            📲
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold truncate">Instala {businessName} en tu celular</p>
            <p className="text-xs text-black/40">Ábrela como app, sin descargar nada de la tienda.</p>
          </div>
          <button onClick={dismiss} className="text-black/30 text-lg leading-none shrink-0" aria-label="Cerrar">
            ×
          </button>
        </div>

        {deferredPrompt ? (
          <button
            onClick={handleInstall}
            className="w-full mt-3 py-2.5 rounded-full text-white text-sm font-semibold"
            style={{ backgroundColor: accent }}
          >
            Instalar app
          </button>
        ) : (
          <>
            <button
              onClick={() => setShowIosHelp((s) => !s)}
              className="w-full mt-3 py-2.5 rounded-full text-white text-sm font-semibold"
              style={{ backgroundColor: accent }}
            >
              {showIosHelp ? 'Ocultar pasos' : 'Cómo instalarla'}
            </button>
            {showIosHelp && (
              <ol className="mt-3 text-xs text-black/60 space-y-1.5 list-decimal list-inside">
                <li>Abre esta tienda en <strong>Safari</strong>.</li>
                <li>Toca el botón <strong>Compartir</strong> (el cuadro con la flecha hacia arriba).</li>
                <li>Elige <strong>"Agregar a pantalla de inicio"</strong>.</li>
                <li>Toca <strong>Agregar</strong>. ¡Listo!</li>
              </ol>
            )}
          </>
        )}
      </div>
    </div>
  );
}
