import { usePaymentConfig } from '../utils/paymentConfig';
import { openWhatsApp } from '../utils/whatsapp';

/** Servicio aparte: el equipo de Bizly le diseña la página al cliente. */
export default function CustomDesignCard({ businessName }: { businessName: string }) {
  const config = usePaymentConfig();
  if (!config?.whatsapp) return null;
  return (
    <div className="bg-bizly-dark text-white rounded-xl p-6">
      <h3 className="font-heading font-semibold">¿Prefieres que la diseñemos por ti?</h3>
      <p className="text-sm text-white/70 mt-1">
        Hacemos tu página personalizada. Desde $2,000 hasta $3,000 MXN, un solo pago, según lo que necesites.
      </p>
      <button
        type="button"
        onClick={() =>
          openWhatsApp(config.whatsapp, `Hola, soy de ${businessName} y quiero que me hagan un diseño personalizado de mi página.`)
        }
        className="mt-4 px-5 py-2.5 rounded-full bg-white text-bizly-dark text-sm font-semibold"
      >
        Pedir mi diseño
      </button>
    </div>
  );
}
