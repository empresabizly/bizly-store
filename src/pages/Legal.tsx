import { ReactNode, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { PLAN_FEATURES, TRIAL_DAYS, TRIAL_PLAN, TRIAL_PRODUCTS, YEAR_COSTS_MONTHS } from '../config/plans';

export const CONTACT_EMAIL = 'contacto@bizlystudio.com';
const UPDATED = '31 de diciembre de 2026';

/** Regresa a donde estaba la persona. Solo va a la portada si llegó directo a esta página. */
function useBack() {
  const navigate = useNavigate();
  const { pathname, search, state } = useLocation();
  return () => {
    if (window.history.state?.idx > 0) navigate(-1);
    else if (state?.legal) navigate(pathname + search, { replace: true, state: null }); // abierto encima: solo se cierra
    else navigate('/');
  };
}

function BackButton() {
  const back = useBack();
  return (
    <button type="button" onClick={back} className="min-h-[44px] -ml-2 px-2 text-base text-bizly-green font-semibold">
      ← Volver
    </button>
  );
}

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bizly-cream">
      <main className="max-w-2xl mx-auto px-6 py-12">
        <BackButton />
        <h1 className="font-heading text-3xl font-bold mt-4">{title}</h1>
        <p className="text-sm text-black/50 mt-1">Última actualización: {UPDATED}</p>
        <div className="mt-8 space-y-6 text-[15px] leading-relaxed text-black/75">{children}</div>
      </main>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="font-heading text-lg font-semibold text-bizly-ink">{title}</h2>
      {children}
    </section>
  );
}

function Mail() {
  return (
    <a href={`mailto:${CONTACT_EMAIL}`} className="text-bizly-green font-medium">
      {CONTACT_EMAIL}
    </a>
  );
}

const SHEETS = { terminos: Terms, privacidad: Privacy, devoluciones: Refunds };
type Sheet = keyof typeof SHEETS;

/** Enlace que abre un texto legal encima de la pantalla actual, sin perder lo que la persona ya escribió. */
export function LegalLink({ page, children }: { page: Sheet; children: ReactNode }) {
  const { pathname, search } = useLocation();
  return (
    <Link to={pathname + search} replace={false} /* misma dirección: sin esto el enrutador no agrega el paso */ state={{ legal: page }} className="underline">
      {children}
    </Link>
  );
}

/** Va una vez en cada pantalla que use LegalLink. Es un paso del historial: el botón Atrás del celular también la cierra. */
export function LegalSheet() {
  const page = (useLocation().state as { legal?: Sheet } | null)?.legal;
  const box = useRef<HTMLDivElement>(null);
  const back = useBack();
  useEffect(() => {
    if (!page) return;
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    document.body.style.overflow = 'hidden';
    const close = (e: KeyboardEvent) => e.key === 'Escape' && back();
    window.addEventListener('keydown', close);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', close);
      before?.focus({ preventScroll: true });
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);
  const Page = page && SHEETS[page];
  if (!Page) return null;
  return (
    <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Texto legal" className="fixed inset-0 z-[60] overflow-y-auto overscroll-contain bg-bizly-cream outline-none">
      <Page />
    </div>
  );
}

export function Privacy() {
  return (
    <LegalPage title="Aviso de privacidad">
      <Block title="Quién cuida tus datos">
        <p>
          Bizly Store es un servicio de Bizly Studio, en Guadalajara, Jalisco, México, responsable de los datos personales que
          se recaban en este sitio. Para cualquier tema de privacidad escribe a <Mail />.
        </p>
      </Block>
      <Block title="Qué datos usamos">
        <p>
          <strong>Si tienes una tienda:</strong> tu nombre, correo, contraseña (guardada de forma cifrada por Google
          Firebase), y lo que publicas de tu negocio: nombre, WhatsApp, ubicación, redes, fotos y productos. Si entras con Google, Google nos da tu nombre, tu correo y tu foto de perfil, nunca tu contraseña.
        </p>
        <p>
          <strong>Si compras en una tienda:</strong> tu nombre, tu teléfono si decides escribirlo, y tu pedido. Esos datos
          los recibe el negocio al que le compras, que es responsable de cómo los usa.
        </p>
        <p>
          <strong>Si pagas un plan en línea:</strong> el pago lo procesa Mercado Pago, que recibe tu correo y tus datos de pago
          con su propio aviso de privacidad. Nosotros solo guardamos el número de pago, el plan, los meses y el monto.
        </p>
        <p>No pedimos ni guardamos números de tarjeta, ni datos sensibles.</p>
      </Block>
      <Block title="Para qué los usamos">
        <p>
          Para crear tu cuenta, mostrar tu tienda, hacer llegar los pedidos, contar visitas de forma anónima, activar tu plan
          y darte ayuda. No vendemos tus datos ni los usamos para publicidad de terceros.
        </p>
      </Block>
      <Block title="Con quién se comparten">
        <p>
          Usamos proveedores que guardan la información por nosotros: Google Firebase (cuentas y base de datos), Cloudinary
          (fotos) y Cloudflare (alojamiento del sitio), que pueden tener servidores fuera de México. Al mandar un pedido se
          abre WhatsApp, que tiene su propio aviso de privacidad.
        </p>
      </Block>
      <Block title="Lo que se guarda en tu navegador">
        <p>
          Guardamos tu sesión, tus productos favoritos y si ya cerraste algún aviso. Puedes borrarlo desde tu navegador
          cuando quieras.
        </p>
      </Block>
      <Block title="Tus derechos">
        <p>
          Puedes pedir ver, corregir o borrar tus datos, oponerte a su uso o retirar tu consentimiento (derechos ARCO).
          Escribe a <Mail /> desde el correo de tu cuenta, dinos qué necesitas y te respondemos en un máximo de 20 días
          hábiles.
        </p>
      </Block>
      <Block title="Cambios">
        <p>Si este aviso cambia, publicamos la nueva versión en esta página con su fecha.</p>
      </Block>
    </LegalPage>
  );
}

export function Terms() {
  return (
    <LegalPage title="Términos y condiciones">
      <Block title="Qué es Bizly Store">
        <p>
          Bizly Store te da las herramientas para crear una tienda en línea y recibir pedidos por WhatsApp. Al crear una
          cuenta aceptas estos términos. Debes ser mayor de edad.
        </p>
      </Block>
      <Block title="Las ventas son entre el negocio y su cliente">
        <p>
          Cada negocio es responsable de sus productos, precios, entregas, garantías, facturas e impuestos. Bizly Store no
          cobra, no entrega y no es parte de la venta.
        </p>
      </Block>
      <Block title="Tu tienda">
        <p>
          Publica solo productos legales, información verdadera y fotos que tengas derecho a usar. No se permiten armas,
          drogas, medicamentos controlados, piratería ni contenido sexual o que promueva la violencia. Podemos suspender una
          tienda que no cumpla.
        </p>
        <p>Tu contenido es tuyo. Nos das permiso de mostrarlo para que tu tienda funcione.</p>
      </Block>
      <Block title="Planes y pagos">
        <p>
          Hay un plan gratis y planes de pago con los precios que se muestran en el sitio. Puedes pagar uno, tres o seis meses, o un año
          completo, que cuesta lo mismo que {YEAR_COSTS_MONTHS} meses. Cada mes pagado son 30 días y el año, 365. Si subes de plan, lo
          que te queda del anterior se convierte en días del nuevo según su precio; para bajar, espera a que termine el que pagaste. Se pagan en
          línea con Mercado Pago y el plan se activa solo al acreditarse el pago. Los planes no se renuevan solos: al vencer, tu tienda pasa al plan Gratis
          y conservas tus productos y tu diseño guardado.
        </p>
        <p>
          La prueba se puede usar una vez por negocio, al subir tus primeros {TRIAL_PRODUCTS} productos: durante {TRIAL_DAYS} días
          usas el diseño del plan {PLAN_FEATURES[TRIAL_PLAN].label}, con los límites de productos y fotos del plan Gratis. No pide
          tarjeta ni se cobra al terminar. Si cambia un precio, el cambio aplica en tu siguiente pago, no
          en el tiempo que ya pagaste.
        </p>
      </Block>
      <Block title="Disponibilidad">
        <p>
          Trabajamos para que el servicio esté siempre disponible, pero puede tener interrupciones. Guarda copia de la
          información importante de tu negocio.
        </p>
      </Block>
      <Block title="Cancelar">
        <p>
          Puedes dejar de usar el servicio cuando quieras y pedir que borremos tu cuenta en <Mail />.
        </p>
      </Block>
      <Block title="Ley aplicable">
        <p>
          Estos términos se rigen por las leyes de México. Nada aquí limita los derechos que te da la Ley Federal de
          Protección al Consumidor.
        </p>
      </Block>
    </LegalPage>
  );
}

export function Refunds() {
  return (
    <LegalPage title="Devoluciones">
      <Block title="Si pagaste un plan de Bizly Store">
        <p>
          Puedes usar el plan Gratis y la prueba antes de pagar; ninguno pide tarjeta. Si pagaste dos veces, pagaste de más o tu plan no se activó,
          te devolvemos ese dinero.
        </p>
        <p>
          Si el plan no es lo que esperabas, pide tu devolución dentro de los 7 días siguientes a tu primer pago. Después de
          ese plazo no se devuelven los días ya usados.
        </p>
        <p>
          Escribe a <Mail /> con el nombre de tu tienda y tu comprobante de Mercado Pago. Devolvemos el dinero por
          Mercado Pago, a la misma forma de pago que usaste.
        </p>
      </Block>
      <Block title="Si compraste en una tienda">
        <p>
          Cada negocio decide sus cambios y devoluciones, y es quien recibió tu pago. Escríbele por el WhatsApp de su tienda.
          Si una tienda parece un fraude, avísanos en <Mail />.
        </p>
      </Block>
    </LegalPage>
  );
}
