import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { track } from '../growth/metrics';
import { isInsideApp } from '../utils/install';

const MESSAGES: Record<string, string> = {
  'auth/popup-blocked': 'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta de nuevo.',
  'auth/network-request-failed': 'No hay internet. Revisa tu conexión e intenta de nuevo.',
  'auth/user-disabled': 'Esta cuenta está suspendida. Escríbenos a contacto@bizlystudio.com.',
};
// La persona cerró la ventana o tocó dos veces: no es un error.
const QUIET = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'];

/** Entrar o crear cuenta con Google. La pantalla que lo usa manda al panel en cuanto hay sesión. */
export default function GoogleButton() {
  const { loginWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Google no permite iniciar sesión dentro de Instagram, Facebook y parecidas.
  if (isInsideApp(navigator.userAgent))
    return <p className="p-4 rounded-lg bg-black/[0.04] text-[15px]">Para entrar con Google, abre esta página en Chrome o Safari. Aquí puedes seguir con tu correo.</p>;

  async function enter() {
    setBusy(true);
    setError('');
    try {
      if (await loginWithGoogle()) track('registro');
    } catch (e) {
      const code = (e as { code?: string }).code || '';
      if (!QUIET.includes(code)) setError(MESSAGES[code] || 'No se pudo entrar con Google. Intenta de nuevo o usa tu correo.');
    }
    setBusy(false);
  }

  return (
    <div>
      <button type="button" onClick={enter} disabled={busy} className="w-full min-h-[52px] rounded-lg border border-black/30 bg-white flex items-center justify-center gap-3 font-semibold text-[17px] hover:bg-black/[0.03] disabled:opacity-60">
        <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="" width={20} height={20} />
        {busy ? 'Abriendo Google...' : 'Continuar con Google'}
      </button>
      {error && <p role="alert" className="mt-3 text-red-700 font-medium">{error}</p>}
    </div>
  );
}

export function OrEmail() {
  return (
    <p className="my-6 flex items-center gap-4 text-sm text-black/60 before:h-px before:flex-1 before:bg-black/15 after:h-px after:flex-1 after:bg-black/15">
      o con tu correo
    </p>
  );
}
