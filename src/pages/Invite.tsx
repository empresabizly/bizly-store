import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PanelLayout from '../components/PanelLayout';
import { withoutProtocol } from '../config/site';
import { useAuth } from '../context/AuthContext';
import { ReferralState, STATE_LABELS, inviteUrl, loadReferrals } from '../growth/referrals';

type Row = Awaited<ReturnType<typeof loadReferrals>>[number];

export default function Invite() {
  const { business, loading } = useAuth();
  const navigate = useNavigate();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const id = business?.id;

  useEffect(() => {
    if (!loading && !business) navigate('/onboarding', { replace: true });
  }, [loading, business, navigate]);
  useEffect(() => {
    if (id) loadReferrals(id).then(setRows).catch(() => setFailed(true));
  }, [id]);
  if (!business) return null;

  const url = inviteUrl(business);
  const message = `Hice la tienda en línea de ${business.name} con Bizly Store y los pedidos me llegan a WhatsApp. Puedes crear la tuya gratis: ${url}`;
  const count = (s: ReferralState[]) => (rows || []).filter((r) => s.includes(r.state)).length;
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Sin permiso: el enlace se puede seleccionar a mano.
    }
  }
  return (
    <PanelLayout active="invitar">
      <main className="max-w-4xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold">Invita a otro negocio</h1>
          <p className="text-black/65 mt-1 max-w-xl">¿Conoces a alguien que vende por mensajes? Mándale tu enlace y aquí ves cómo le va con su tienda.</p>
        </div>
        <section className="bg-white border border-black/10 rounded-xl p-5 sm:p-7">
          <h2 className="font-heading text-lg font-semibold">Tu enlace para invitar</h2>
          <div className="flex items-center gap-2 mt-4 border border-black/20 rounded-lg pl-4 pr-1.5 py-1.5">
            <span className="flex-1 min-w-0 truncate font-medium select-all">{withoutProtocol(url)}</span>
            <button onClick={copy} className="shrink-0 px-4 py-2.5 rounded-md border border-black/20 text-sm font-semibold">{copied ? 'Copiado' : 'Copiar'}</button>
          </div>
          <a href={`https://wa.me/?text=${encodeURIComponent(message)}`} target="_blank" rel="noreferrer" className="mt-3 inline-block px-5 py-3 rounded-lg bg-bizly-green text-white font-semibold">
            Mandar por WhatsApp
          </a>
        </section>
        <section className="bg-white border border-black/10 rounded-xl overflow-hidden">
          <dl className="grid grid-cols-3 border-b border-black/10">
            {[['Tiendas creadas', rows?.length], ['Con productos', count(['activa', 'con_plan'])], ['Con plan de pago', count(['con_plan'])]].map(([l, v]) => (
              <div key={l} className="p-4 sm:p-6 border-r border-black/10 last:border-0">
                <dt className="text-sm text-black/65 leading-tight">{l}</dt>
                <dd className="mt-1 text-3xl font-bold tabular-nums">{rows ? v : '–'}</dd>
              </div>
            ))}
          </dl>
          {failed ? (
            <p className="p-6 text-black/65">No se pudieron cargar tus invitaciones. Intenta más tarde.</p>
          ) : !rows ? (
            <p className="p-6 text-black/65">Cargando...</p>
          ) : !rows.length ? (
            <p className="p-6 text-black/65">Cuando alguien cree su tienda con tu enlace, aparece aquí.</p>
          ) : (
            <ul className="divide-y divide-black/10">
              {rows.map((r) => (
                <li key={r.business.id} className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block font-medium truncate">{r.business.name}</span>
                    <span className="block text-sm text-black/60">{new Date(r.at).toLocaleDateString('es-MX', { day: 'numeric', month: 'long' })}</span>
                  </span>
                  <span className="text-sm font-medium text-right">{STATE_LABELS[r.state]}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </PanelLayout>
  );
}
