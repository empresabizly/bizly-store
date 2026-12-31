import { Link } from 'react-router-dom';
import { PRESETS } from '../config/recipes';
import { PLAN_FEATURES, PLAN_ORDER, TRIAL_DAYS, TRIAL_PLAN, TRIAL_PRODUCTS } from '../config/plans';
import PlanList from '../components/PlanList';

const STEPS = [
  { title: 'Crea tu negocio', desc: 'Nombre, giro, logo y WhatsApp en un solo paso.' },
  { title: 'Elige tu diseño', desc: 'Escoge uno listo y cámbialo viendo cómo queda.' },
  { title: 'Comparte y vende', desc: 'Sube tus productos y manda tu enlace.' },
];

// Para qué giros se antoja cada diseño. Las capturas viven en public/plantillas.
const GOOD_FOR: Record<string, string> = {
  editorial: 'Decoración, moda y arte',
  luxury: 'Perfumes, joyería y relojes',
  modern: 'Un producto estrella',
  minimal: 'Velas, belleza y papelería',
  bold: 'Comida, bebidas y antojos',
  creative: 'Plantas, regalos y manualidades',
  magazine: 'Café, libros y marcas con historia',
  corporate: 'Mayoreo, servicios y empresas',
};

export default function Landing() {
  return (
    <div className="min-h-screen bg-bizly-cream">
      {/* Hero */}
      <header className="bg-bizly-dark text-white">
        <nav className="max-w-6xl mx-auto flex items-center justify-between px-5 sm:px-6 py-4 lg:py-5">
          <img src="/logo.png" alt="Bizly Store" className="h-10 w-auto" />
          <div className="flex gap-2 sm:gap-3">
            <Link to="/login" className="px-4 py-2 text-sm rounded-full border border-white/30 hover:bg-white/10 transition">
              Iniciar sesión
            </Link>
            <Link to="/registro" className="hidden sm:block px-4 py-2 text-sm rounded-full bg-bizly-green hover:opacity-90 transition font-medium">
              Crear mi tienda gratis
            </Link>
          </div>
        </nav>
        <div className="max-w-6xl mx-auto px-5 sm:px-6 pt-8 lg:pt-10 lg:pb-16 grid lg:grid-cols-[1fr_1.25fr] gap-9 lg:gap-14 items-center">
          <div>
            <h1 className="font-heading text-[2.35rem] sm:text-5xl lg:text-[3.4rem] font-bold leading-[1.08] tracking-tight">
              Tu tienda en línea, lista para vender
            </h1>
            <p className="mt-4 text-white/75 text-lg leading-relaxed max-w-md">
              Escoge un diseño, sube tus productos y recibe los pedidos en tu WhatsApp. La haces desde tu celular.
            </p>
            <Link
              to="/registro"
              className="block sm:inline-block text-center mt-6 px-8 py-3.5 rounded-full bg-bizly-green font-semibold hover:opacity-90 transition"
            >
              Crear mi tienda gratis
            </Link>
          </div>
          <div className="relative pb-6 lg:pb-0">
            <img
              src="/plantillas/portada-compu.webp"
              alt="Tienda de ejemplo vista en una computadora"
              width={1280}
              height={800}
              className="w-[92%] lg:w-full h-auto rounded-lg"
            />
            <img
              src="/plantillas/luxury.webp"
              alt="Otra tienda de ejemplo vista en un celular"
              width={468}
              height={912}
              className="absolute right-0 lg:-right-4 bottom-0 lg:-bottom-8 w-[27%] h-auto rounded-xl border-[3px] border-bizly-dark"
            />
          </div>
        </div>
      </header>

      {/* Cómo funciona */}
      <section className="max-w-6xl mx-auto px-5 sm:px-6 py-10 lg:py-14">
        <h2 className="font-heading text-2xl lg:text-3xl font-semibold">Cómo funciona</h2>
        <ol className="mt-4 lg:mt-7 grid md:grid-cols-3 md:gap-10 divide-y md:divide-y-0 divide-black/10">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 py-4 md:py-0">
              <span className="font-heading text-3xl font-bold leading-none text-bizly-green w-6 shrink-0">{i + 1}</span>
              <div>
                <h3 className="font-heading font-semibold leading-tight">{s.title}</h3>
                <p className="mt-1 text-[15px] text-black/65">{s.desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Plantillas */}
      <section className="bg-bizly-dark text-white py-10 lg:py-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <div className="lg:flex items-end justify-between gap-16">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold tracking-tight leading-tight max-w-lg">
              Ocho diseños que no se parecen entre sí
            </h2>
            <p className="mt-3 lg:mt-0 text-white/75 leading-relaxed max-w-md">
              Con BIZLY STUDIO cambias fotos, letras, colores y el orden de cada parte, y ves cómo queda antes de publicar. Incluido en el
              plan {PLAN_FEATURES.negocio.label}.
            </p>
          </div>
          <ul className="mt-7 lg:mt-10 grid grid-cols-2 lg:grid-cols-4 gap-x-3 gap-y-6 lg:gap-x-6 lg:gap-y-10">
            {PRESETS.map((p) => (
              <li key={p.key}>
                <img
                  src={`/plantillas/${p.key}.webp`}
                  alt={`Tienda de ejemplo con el diseño ${p.label}`}
                  width={468}
                  height={912}
                  loading="lazy"
                  className="w-full h-auto rounded-lg"
                />
                <h3 className="mt-2.5 font-heading font-semibold">{p.label}</h3>
                <p className="text-sm text-white/70 leading-snug">{GOOD_FOR[p.key]}</p>
              </li>
            ))}
          </ul>
          <p className="mt-7 text-sm text-white/60">Las tiendas de las imágenes son ejemplos, no negocios reales.</p>
        </div>
      </section>

      {/* Planes */}
      <section className="bg-white py-10 lg:py-16">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <h2 className="font-heading text-2xl lg:text-3xl font-semibold mb-6 lg:mb-9">Planes</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
            {PLAN_ORDER.map((key) => {
              const p = PLAN_FEATURES[key];
              return (
                <div key={key} className="border border-black/10 rounded-2xl p-5 lg:p-6">
                  <h3 className="font-heading font-semibold">{p.label}</h3>
                  <p className="mt-2">
                    <span className="text-3xl font-bold">${p.monthlyPrice}</span>
                    <span className="text-sm text-black/50">{p.monthlyPrice ? ' MXN al mes' : ' MXN'}</span>
                  </p>
                  <p className="mt-1 mb-5 text-sm text-black/60">{p.tagline}</p>
                  <PlanList plan={key} />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cierre */}
      <section className="bg-bizly-green text-white">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 py-10 lg:py-14 lg:flex items-center justify-between gap-16">
          <div className="max-w-xl">
            <h2 className="font-heading text-3xl lg:text-4xl font-bold leading-tight tracking-tight">
              Empieza gratis. Paga cuando vendas más.
            </h2>
            <p className="mt-3 leading-relaxed">
              Sube tus primeros {TRIAL_PRODUCTS} productos y desbloquea {TRIAL_DAYS} días del diseño {PLAN_FEATURES[TRIAL_PLAN].label}. Si te
              gusta, sigues por ${PLAN_FEATURES[TRIAL_PLAN].monthlyPrice} al mes. Si no, tu tienda se queda abierta en el plan Gratis.
            </p>
          </div>
          <div className="mt-6 lg:mt-0 shrink-0 text-center">
            <Link to="/registro" className="block px-9 py-3.5 rounded-full bg-white text-bizly-ink font-semibold hover:opacity-90 transition">
              Crear mi tienda gratis
            </Link>
            <p className="mt-3 text-sm">Sin tarjeta y sin cobros automáticos</p>
          </div>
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
