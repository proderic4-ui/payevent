import { FormEvent, useMemo, useState } from 'react';
import { CheckCircle2, HeartHandshake, MapPin, Users } from 'lucide-react';
import { PayEventItem, PaymentOperator } from '../types/payevent';
import { formatFCFA } from '../services/payeventService';
import { MobileMoneySelector } from '../components/MobileMoneySelector';

interface CagnottePageProps {
  events: PayEventItem[];
  selectedEventId: string;
  onSelectEvent: (eventId: string) => void;
  onProcessDonation: (payload: {
    eventId: string;
    amount: number;
    payerName: string;
    phone: string;
    operator: PaymentOperator;
  }) => void;
  onCreateEventClick: () => void;
}

export function CagnottePage({
  events,
  selectedEventId,
  onSelectEvent,
  onProcessDonation,
  onCreateEventClick,
}: CagnottePageProps) {
  const cagnottes = useMemo(() => events.filter((e) => e.type === 'cagnotte'), [events]);
  const activeEvent = cagnottes.find((e) => e.id === selectedEventId) || cagnottes[0];

  const [presetAmount, setPresetAmount] = useState<number>(1000);
  const [isCustom, setIsCustom] = useState(false);
  const [customAmount, setCustomAmount] = useState<number>(2500);
  const [payerName, setPayerName] = useState('');
  const [phone, setPhone] = useState('+228 ');
  const [operator, setOperator] = useState<PaymentOperator>('Flooz');
  const [confirmation, setConfirmation] = useState<{
    amount: number;
    operator: PaymentOperator;
    title: string;
  } | null>(null);

  if (!activeEvent) {
    return (
      <div className="rounded-3xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
        <p className="text-base font-semibold text-neutral-900 sm:text-lg">
          Aucune cagnotte pour le moment
        </p>
        <button
          type="button"
          onClick={onCreateEventClick}
          className="mt-5 inline-flex min-h-[48px] items-center justify-center rounded-full bg-orange-500 px-7 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-orange-600"
        >
          Créer mon événement gratuit
        </button>
      </div>
    );
  }

  const collected = activeEvent.collectedAmount || 0;
  const goal = activeEvent.goalAmount || 500000;
  const percentage = Math.min(100, Math.round((collected / goal) * 100));
  const finalAmount = isCustom ? Math.max(100, customAmount) : presetAmount;

  const handleDonate = (e: FormEvent) => {
    e.preventDefault();
    onProcessDonation({
      eventId: activeEvent.id,
      amount: finalAmount,
      payerName: payerName.trim() || 'Donateur Solidaire',
      phone: phone.trim() || '+228 90 00 00 00',
      operator,
    });
    setConfirmation({
      amount: finalAmount,
      operator,
      title: activeEvent.title,
    });
    setPayerName('');
  };

  return (
    <div className="space-y-8 pb-12">
      {cagnottes.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {cagnottes.map((evt) => (
            <button
              key={evt.id}
              type="button"
              onClick={() => {
                onSelectEvent(evt.id);
                setConfirmation(null);
              }}
              className={`min-h-[40px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                evt.id === activeEvent.id
                  ? 'border-orange-500 bg-orange-500 text-white'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:border-neutral-400'
              }`}
            >
              {evt.title}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Colonne gauche : Présentation et progression */}
        <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white lg:col-span-7">
          <div className="aspect-[4/3] w-full bg-neutral-100">
            <img
              src={activeEvent.coverImage}
              alt={activeEvent.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
              <span className="font-semibold text-orange-600">Cagnotte Solidaire</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {activeEvent.city}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeEvent.promoterName}</span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
              {activeEvent.title}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
              {activeEvent.description}
            </p>

            {/* Barre de progression 0% à 100% */}
            <div className="mt-6 rounded-2xl bg-neutral-50 p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <span className="font-display text-2xl font-extrabold text-neutral-950 tabular-nums sm:text-3xl">
                    {formatFCFA(collected)}
                  </span>
                  <span className="ml-2 text-sm text-neutral-500 tabular-nums">
                    sur {formatFCFA(goal)}
                  </span>
                </div>
                <span className="font-mono text-base font-bold text-orange-600 tabular-nums">
                  {percentage}%
                </span>
              </div>

              <div
                className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-neutral-200"
                role="progressbar"
                aria-valuenow={percentage}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className="h-full rounded-full bg-orange-500 transition-all duration-500"
                  style={{ width: `${percentage}%` }}
                />
              </div>

              <div className="mt-3 flex items-center justify-between text-xs font-medium text-neutral-600">
                <span className="inline-flex items-center gap-1.5 tabular-nums">
                  <Users className="h-4 w-4 text-neutral-400" />
                  {activeEvent.donorsCount || 0} donateurs
                </span>
                <span>{activeEvent.date}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Colonne droite : Formulaire de Don */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-8">
            <div className="flex items-center gap-2.5">
              <HeartHandshake className="h-5 w-5 text-orange-500" />
              <h2 className="font-display text-xl font-bold text-neutral-950">
                Faire un don maintenant
              </h2>
            </div>
            <p className="mt-1 text-sm text-neutral-600">
              100% sécurisé via Mobile Money. Chaque franc compte.
            </p>

            {confirmation && (
              <div
                role="status"
                className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4"
              >
                <div className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-sm font-bold text-emerald-950">
                      Merci pour votre don de {formatFCFA(confirmation.amount)} !
                    </p>
                    <p className="text-xs text-emerald-800">
                      Paiement {confirmation.operator} validé pour « {confirmation.title} ».
                    </p>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleDonate} className="mt-5 space-y-5">
              <div>
                <span className="block text-sm font-semibold text-neutral-800">
                  Choisir un montant
                </span>
                <div className="mt-2 grid grid-cols-2 gap-2.5">
                  {[500, 1000, 5000].map((amt) => {
                    const active = !isCustom && presetAmount === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setIsCustom(false);
                          setPresetAmount(amt);
                        }}
                        className={`min-h-[48px] rounded-full border px-4 py-2 text-sm font-bold tabular-nums transition-colors ${
                          active
                            ? 'border-orange-500 bg-orange-500 text-white'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-900 hover:border-orange-400'
                        }`}
                      >
                        {new Intl.NumberFormat('fr-FR').format(amt)} F
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setIsCustom(true)}
                    className={`min-h-[48px] rounded-full border px-4 py-2 text-sm font-bold transition-colors ${
                      isCustom
                        ? 'border-orange-500 bg-orange-500 text-white'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-900 hover:border-orange-400'
                    }`}
                  >
                    Autre montant
                  </button>
                </div>

                {isCustom && (
                  <div className="mt-3">
                    <label htmlFor="custom-don" className="block text-xs font-medium text-neutral-600">
                      Montant personnalisé (FCFA)
                    </label>
                    <input
                      id="custom-don"
                      type="number"
                      min={100}
                      step={100}
                      value={customAmount}
                      onChange={(e) => setCustomAmount(Number(e.target.value) || 0)}
                      className="mt-1 h-12 w-full rounded-xl border border-neutral-300 px-4 font-mono text-base font-bold tabular-nums focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-neutral-800">
                  Moyen de paiement
                </span>
                <MobileMoneySelector value={operator} onChange={setOperator} />
              </div>

              <div>
                <label htmlFor="donor-name" className="block text-xs font-semibold text-neutral-700">
                  Votre nom (ou Pseudonyme)
                </label>
                <input
                  id="donor-name"
                  type="text"
                  required
                  value={payerName}
                  onChange={(e) => setPayerName(e.target.value)}
                  placeholder="Ex: Yao Mensah"
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="donor-phone" className="block text-xs font-semibold text-neutral-700">
                  Numéro Mobile Money
                </label>
                <input
                  id="donor-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+228 90 12 34 56"
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 font-mono text-sm tabular-nums"
                />
              </div>

              <button
                type="submit"
                className="min-h-[52px] w-full rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
              >
                Donner {formatFCFA(finalAmount)} via {operator}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
