import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GoogleButton, { OrEmail } from '../components/GoogleButton';
import { findDemo } from '../demos/data';
import { track } from '../growth/metrics';
import { rememberStart } from '../growth/start';
import { Phone } from '../marketing/parts';
import { LegalLink, LegalSheet } from './Legal';

export default function Register() {
  const { register, user, business, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [start] = useState(() => rememberStart(params));
  const demo = findDemo(start.demo || '') || findDemo('emprende')!;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Quien ya entró no necesita otra cuenta: sigue donde se quedó.
  useEffect(() => {
    if (user && !authLoading && !loading) navigate(business ? '/dashboard' : '/onboarding', { replace: true });
  }, [user, business, authLoading, loading, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    setLoading(true);
    try {
      await register(email.trim(), password, name.trim());
      track('registro');
      navigate('/onboarding', { replace: true });
    } catch (err: any) {
      setError(traduceErrorFirebase(err.code));
    } finally {
      setLoading(false);
    }
  }

  const input = 'w-full mt-1.5 px-4 py-3 text-base border border-black/25 rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green';
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[1fr_1.1fr] bg-white text-bizly-ink">
      <main className="px-5 sm:px-10 lg:px-16 py-7 lg:py-10 flex flex-col">
        <Link to="/" aria-label="Volver al inicio" className="self-start bg-bizly-dark rounded-lg px-3 py-2">
          <img src="/logo.png" alt="Bizly Store" className="h-8 w-auto" />
        </Link>
        <div className="w-full max-w-md mx-auto my-auto py-8">
          <h1 className="font-heading font-bold text-3xl lg:text-4xl tracking-tight leading-tight">Crea tu cuenta y arma tu tienda</h1>
          <p className="mt-3 text-black/70">
            {start.demo ? `Vas a empezar con ${demo.studio ? 'una plantilla parecida a la' : 'la plantilla'} de ${demo.store}. ` : ''}Gratis, sin tarjeta. Después de esto siguen 6 pasos cortos.
          </p>
          <div className="mt-7"><GoogleButton /></div>
          <OrEmail />
          <form onSubmit={handleSubmit} className="space-y-5">
            <label className="block font-medium">
              Tu nombre
              <input className={input} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" required />
            </label>
            <label className="block font-medium">
              Correo
              <input type="email" inputMode="email" className={input} value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </label>
            <div>
              <div className="flex items-baseline justify-between">
                <label htmlFor="clave" className="font-medium">Contraseña</label>
                <button type="button" onClick={() => setVisible(!visible)} className="text-sm font-medium underline underline-offset-4">
                  {visible ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              <input id="clave" type={visible ? 'text' : 'password'} className={input} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" aria-describedby="clave-ayuda" required />
              <p id="clave-ayuda" className="mt-1.5 text-sm text-black/60">Mínimo 8 caracteres.</p>
            </div>
            {error && <p role="alert" className="text-red-700 font-medium">{error}</p>}
            <button type="submit" disabled={loading} className="w-full min-h-[52px] rounded-lg bg-bizly-lime text-bizly-dark font-heading font-semibold text-lg disabled:opacity-60">
              {loading ? 'Creando cuenta...' : 'Continuar'}
            </button>
          </form>
          <p className="text-sm mt-4 text-black/60">
            Al continuar aceptas los <LegalLink page="terminos">términos</LegalLink> y el{' '}
            <LegalLink page="privacidad">aviso de privacidad</LegalLink>.
          </p>
          <p className="mt-6">
            ¿Ya tienes cuenta? <Link to="/login" className="font-semibold underline underline-offset-4">Inicia sesión</Link>
          </p>
        </div>
      </main>
      <aside className="hidden lg:flex items-end justify-center overflow-hidden max-h-screen sticky top-0 pt-16" style={{ backgroundColor: demo.bg, color: demo.dark ? '#fff' : undefined }}>
        <Phone demo={demo.key} moves alt={`${demo.store}, tienda de ejemplo`} className="w-[330px] translate-y-20" />
      </aside>
      <LegalSheet />
    </div>
  );
}

function traduceErrorFirebase(code: string) {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'Ese correo ya tiene cuenta. Inicia sesión con él.';
    case 'auth/invalid-email':
      return 'Revisa tu correo: parece que le falta algo.';
    case 'auth/weak-password':
      return 'Esa contraseña es muy fácil. Agrega más letras o números.';
    case 'auth/network-request-failed':
      return 'No hay internet. Revisa tu conexión e intenta de nuevo.';
    default:
      return 'No se pudo crear la cuenta. Intenta de nuevo.';
  }
}
