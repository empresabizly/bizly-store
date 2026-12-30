import { Link } from 'react-router-dom';
import { PRESETS } from '../config/recipes';
import { PresetThumb } from '../studio/Thumbs';
import { PLAN_FEATURES, PLAN_ORDER, TRIAL_DAYS } from '../config/plans';

export default function Landing() {
  return (
    <div className="min-h-screen bg-bizly-cream">
      {/* Hero */}
      <header className="bg-bizly-dark text-white">
        <nav className="max-w-6xl mx-auto flex items-center justify-between px-6 py-5">
          <img src="/logo.png" alt="Bizly Store" className="h-10 w-auto" />
          <div className="flex gap-3">
            <Link to="/login" className="px-4 py-2 text-sm rounded-full border border-white/30 hover:bg-white/10 transition">
              Iniciar sesión
            </Link>
            <Link to="/registro" className="px-4 py-2 text-sm rounded-full bg-bizly-green hover:opacity-90 transition font-medium">
              Crear mi tienda gratis
            </Link>
          </div>
        </nav>
        <div className="max-w-3xl mx-auto text-center px-6 py-20">
          <h1 className="font-heading text-4xl md:text-5xl font-bold leading-tight">
            Tu tienda online profesional lista en minutos.
          </h1>
          <p className="mt-5 text-white/70 text-lg">
            Crea tu catálogo, personaliza tu diseño y recibe pedidos por WhatsApp. Sin conocimientos técnicos.
          </p>
          <Link
            to="/registro"
            className="inline-block mt-8 px-8 py-3 rounded-full bg-bizly-green font-semibold hover:opacity-90 transition"
          >
            Crear mi tienda gratis
          </Link>
        </div>
      </header>

      {/* Cómo funciona */}
      <section className="max-w-5xl mx-auto px-6 py-16">
        <h2 className="text-center font-heading text-2xl font-semibold mb-10">Cómo funciona</h2>
        <div className="grid md:grid-cols-3 gap-8 text-center">
          {[
            { step: '1', title: 'Crea tu negocio', desc: 'Nombre, categoría, logo y WhatsApp en un solo paso.' },
            { step: '2', title: 'Elige tu diseño', desc: 'Escoge un diseño listo y cámbialo a tu gusto, viendo cómo queda.' },
            { step: '3', title: 'Comparte y vende', desc: 'Sube tus productos y comparte tu enlace con tus clientes.' },
          ].map((s) => (
            <div key={s.step} className="p-6 rounded-2xl bg-white shadow-sm">
              <div className="w-10 h-10 mx-auto rounded-full bg-bizly-green text-white flex items-center justify-center font-bold">
                {s.step}
              </div>
              <h3 className="mt-4 font-heading font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-black/60">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Studio */}
      <section className="bg-bizly-dark text-white">
        <div className="max-w-6xl mx-auto px-6 py-16 lg:py-24 grid lg:grid-cols-[1fr_1.3fr] gap-10 lg:gap-16 items-center">
          <div>
            <h2 className="font-heading text-3xl lg:text-4xl font-bold tracking-tight">BIZLY STUDIO</h2>
            <p className="mt-3 text-xl">Tu tienda. Tu identidad. Tu diseño.</p>
            <p className="mt-5 text-white/75 leading-relaxed max-w-md">
              Con Bizly Store creas tu tienda. Con Studio la diseñas: eliges una estructura, mueves y agregas secciones, y ves el
              resultado en teléfono, tablet y computadora antes de publicarlo. Incluido en el plan {PLAN_FEATURES.negocio.label}.
            </p>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PRESETS.map((p) => (
              <li key={p.key} className="bg-white text-bizly-ink">
                <PresetThumb preset={p} accent="#2E8B00" />
                <p className="px-3 py-2 text-sm font-medium border-t border-black/10">{p.label}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Planes */}
      <section className="bg-white py-16">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-center font-heading text-2xl font-semibold mb-10">Planes</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {PLAN_ORDER.map((key) => {
              const p = PLAN_FEATURES[key];
              return (
                <div key={key} className="border rounded-2xl p-6">
                  <h3 className="font-heading font-semibold">{p.label}</h3>
                  <p className="mt-2">
                    <span className="text-3xl font-bold">${p.monthlyPrice}</span>
                    <span className="text-sm text-black/50">{p.monthlyPrice ? ' MXN al mes' : ' MXN'}</span>
                  </p>
                  <ul className="mt-4 space-y-2 text-sm text-black/60">
                    {p.bullets.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
          <p className="text-center text-sm text-black/60 mt-8">
            Todas las tiendas pueden probar el plan Emprendedor {TRIAL_DAYS} días gratis, sin tarjeta.
          </p>
        </div>
      </section>

      <footer className="text-center py-8 text-sm text-black/50">
        © {new Date().getFullYear()} Bizly Store — un producto de Bizlystudio
        <div className="flex justify-center gap-5 mt-3">
          <Link to="/privacidad">Privacidad</Link>
          <Link to="/terminos">Términos</Link>
          <Link to="/devoluciones">Devoluciones</Link>
        </div>
      </footer>
    </div>
  );
}
