import { FormEvent, useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase/config';
import GoogleButton, { OrEmail } from '../components/GoogleButton';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user && !authLoading && !loading) navigate('/dashboard', { replace: true });
  }, [user, authLoading, loading, navigate]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch {
      setError('Correo o contraseña incorrectos. Si creaste tu cuenta con Google, entra con el botón de Google.');
    } finally {
      setLoading(false);
    }
  }

  async function handleReset() {
    setError('');
    setNotice('');
    if (!email.trim()) {
      setError('Escribe tu correo arriba y vuelve a tocar aquí.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // No se dice si el correo existe o no, por privacidad.
    }
    setNotice('Si ese correo tiene cuenta, te llegará un mensaje para cambiar tu contraseña. Revisa también spam.');
  }

  return (
    <div className="min-h-screen bg-bizly-cream flex items-center justify-center px-6">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-sm p-8">
        <h1 className="font-heading text-xl font-bold text-center">Inicia sesión</h1>

        <div className="mt-6"><GoogleButton /></div>
        <OrEmail />
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Correo</label>
            <input
              type="email"
              className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="text-sm font-medium">Contraseña</label>
            <input
              type="password"
              className="w-full mt-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-bizly-green"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-bizly-green text-white font-semibold disabled:opacity-60"
          >
            {loading ? 'Entrando...' : 'Entrar'}
          </button>
        </form>

        <button type="button" onClick={handleReset} className="block mx-auto mt-4 text-sm text-black/60 underline">
          Olvidé mi contraseña
        </button>
        {notice && <p className="text-sm text-bizly-green text-center mt-2">{notice}</p>}

        <p className="text-center text-sm mt-6 text-black/60">
          ¿No tienes cuenta?{' '}
          <Link to="/registro" className="text-bizly-green font-medium">
            Regístrate
          </Link>
        </p>
      </div>
    </div>
  );
}
