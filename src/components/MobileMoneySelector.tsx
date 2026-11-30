import { PaymentOperator } from '../types/payevent';

interface MobileMoneySelectorProps {
  value: PaymentOperator;
  onChange: (op: PaymentOperator) => void;
}

const OPERATORS: Array<{
  id: PaymentOperator;
  label: string;
  network: string;
  accent: string;
}> = [
  { id: 'Flooz', label: 'Flooz', network: 'Moov Africa', accent: 'border-sky-600 bg-sky-50 text-sky-900' },
  { id: 'TMoney', label: 'TMoney', network: 'Mixx by Yas', accent: 'border-amber-500 bg-amber-50 text-amber-950' },
  { id: 'Moov Money', label: 'Moov Money', network: 'UEMOA Direct', accent: 'border-orange-500 bg-orange-50 text-orange-950' },
];

export function MobileMoneySelector({ value, onChange }: MobileMoneySelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Moyen de paiement Mobile Money">
      {OPERATORS.map((op) => {
        const selected = value === op.id;
        return (
          <button
            key={op.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(op.id)}
            className={`flex min-h-[52px] flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 ${
              selected
                ? `${op.accent} ring-2 ring-orange-500/30 font-semibold`
                : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-300'
            }`}
          >
            <span className="text-xs font-bold whitespace-nowrap sm:text-sm">{op.label}</span>
            <span className="mt-0.5 text-[11px] text-neutral-500 whitespace-nowrap">{op.network}</span>
          </button>
        );
      })}
    </div>
  );
}
