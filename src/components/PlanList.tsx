import { Business } from '../types';
import { planIncludes } from '../config/plans';

function Item({ text, strong }: { text: string; strong?: boolean }) {
  return (
    <li className={`flex gap-2.5 ${strong ? 'text-bizly-ink font-medium' : 'text-black/60'}`}>
      <svg viewBox="0 0 16 16" aria-hidden="true" className="w-4 h-4 mt-0.5 shrink-0 text-bizly-green" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M3 8.5l3.2 3.2L13 4.8" />
      </svg>
      <span>{text}</span>
    </li>
  );
}

/** Todo lo que trae un plan: primero lo nuevo y luego lo que conserva del anterior. */
export default function PlanList({ plan }: { plan: Business['plan'] }) {
  const { limits, adds, inherits, from } = planIncludes(plan);
  return (
    <div className="text-sm">
      <ul className="space-y-2">
        {[...limits, ...adds].map((t) => (
          <Item key={t} text={t} strong />
        ))}
      </ul>
      {from && (
        <>
          <p className="mt-5 pt-4 mb-2.5 border-t border-black/10 text-black/60">Y también todo lo de {from}:</p>
          <ul className="space-y-2">
            {inherits.map((t) => (
              <Item key={t} text={t} />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
