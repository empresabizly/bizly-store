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
}: {
  slug: string;
  businessName: string;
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
    <section className="st-wrap pt-16 lg:pt-24">
      <div className="border-y st-line py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-semibold">Ten {businessName} en tu celular</p>
          <p className="text-sm st-muted mt-0.5">Se abre como una app y no ocupa casi espacio.</p>
          {showIosHelp && (
            <ol className="mt-3 text-sm st-muted space-y-1 list-decimal list-inside">
              <li>Abre esta tienda en Safari.</li>
              <li>Toca el botón Compartir, el cuadro con la flecha hacia arriba.</li>
              <li>Elige "Agregar a pantalla de inicio" y toca Agregar.</li>
            </ol>
          )}
        </div>
        <div className="flex items-center gap-5 shrink-0">
          <button
            onClick={deferredPrompt ? handleInstall : () => setShowIosHelp((s) => !s)}
            className="st-button st-button-outline px-6 py-2.5 text-sm"
          >
            {deferredPrompt ? 'Instalar' : showIosHelp ? 'Ocultar pasos' : 'Ver cómo'}
          </button>
          <button onClick={dismiss} className="text-sm st-muted underline underline-offset-4">
            No, gracias
          </button>
        </div>
      </div>
    </section>
  );
}
