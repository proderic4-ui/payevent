import { FormEvent, useMemo, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Printer, Ticket, X } from 'lucide-react';
import { IssuedTicket, PayEventItem, PaymentOperator, TicketTier } from '../types/payevent';
import { formatFCFA } from '../services/payeventService';
import { MobileMoneySelector } from '../components/MobileMoneySelector';
import { TicketQrCode } from '../components/TicketQrCode';

interface TicketPageProps {
  events: PayEventItem[];
  selectedEventId: string;
  onSelectEvent: (eventId: string) => void;
  onPurchaseTicket: (payload: {
    eventId: string;
    tierId: string;
    quantity: number;
    payerName: string;
    phone: string;
    operator: PaymentOperator;
  }) => IssuedTicket | undefined;
  onCreateEventClick: () => void;
}

export function TicketPage({
  events,
  selectedEventId,
  onSelectEvent,
  onPurchaseTicket,
  onCreateEventClick,
}: TicketPageProps) {
  const ticketEvents = useMemo(() => events.filter((e) => e.type === 'ticket'), [events]);
  const activeEvent =
    ticketEvents.find((e) => e.id === selectedEventId) || ticketEvents[0];

  const [selectedTier, setSelectedTier] = useState<TicketTier | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [buyerName, setBuyerName] = useState('');
  const [phone, setPhone] = useState('+228 ');
  const [operator, setOperator] = useState<PaymentOperator>('Flooz');
  const [issuedTicket, setIssuedTicket] = useState<IssuedTicket | null>(null);

  if (!activeEvent) {
    return (
      <div className="rounded-3xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
        <p className="text-base font-semibold text-neutral-900 sm:text-lg">
          Aucun ticket pour le moment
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

  const handleBuySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedTier) return;

    const ticket = onPurchaseTicket({
      eventId: activeEvent.id,
      tierId: selectedTier.id,
      quantity,
      payerName: buyerName.trim() || 'Participant',
      phone: phone.trim() || '+228 90 00 00 00',
      operator,
    });

    if (ticket) {
      setIssuedTicket(ticket);
    }
    setSelectedTier(null);
    setQuantity(1);
  };

  return (
    <div className="space-y-8 pb-12">
      {ticketEvents.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {ticketEvents.map((evt) => (
            <button
              key={evt.id}
              type="button"
              onClick={() => {
                onSelectEvent(evt.id);
                setIssuedTicket(null);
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

      {/* En-tête événement billetterie */}
      <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-white">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="aspect-[4/3] lg:col-span-5 lg:aspect-auto lg:h-full">
            <img
              src={activeEvent.coverImage}
              alt={activeEvent.title}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
              <span className="font-semibold text-orange-600">Billetterie Officielle</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {activeEvent.city}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                {activeEvent.date}
              </span>
            </div>

            <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">
              {activeEvent.title}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
              {activeEvent.description}
            </p>
            <p className="mt-4 text-xs font-medium text-neutral-500">
              Organisé par <strong className="text-neutral-900">{activeEvent.promoterName}</strong> ·
              QR Code délivré instantanément après paiement.
            </p>
          </div>
        </div>
      </section>

      {/* Billet QR Code généré après paiement */}
      {issuedTicket && (
        <section
          aria-live="polite"
          className="rounded-3xl border-2 border-orange-500 bg-neutral-950 p-6 text-white sm:p-8"
        >
          <div className="flex flex-col items-center gap-6 md:flex-row md:justify-between">
            <div className="space-y-3 text-center md:text-left">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                Billet confirmé · Paiement {issuedTicket.operator}
              </div>
              <h2 className="font-display text-2xl font-extrabold sm:text-3xl">
                {issuedTicket.eventTitle}
              </h2>
              <div className="space-y-1 text-sm text-neutral-300">
                <p>
                  Titulaire : <strong className="text-white">{issuedTicket.buyerName}</strong> (
                  <span className="font-mono">{issuedTicket.buyerPhone}</span>)
                </p>
                <p>
                  Catégorie :{' '}
                  <strong className="text-orange-400">
                    {issuedTicket.quantity}x {issuedTicket.tierName}
                  </strong>{' '}
                  · {formatFCFA(issuedTicket.amountPaid)}
                </p>
                <p>
                  {issuedTicket.eventCity} · {issuedTicket.eventDate}
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-bold text-neutral-950 hover:bg-orange-500 hover:text-white"
                >
                  <Printer className="h-4 w-4" />
                  Imprimer / Sauvegarder mon billet
                </button>
              </div>
            </div>

            <div className="shrink-0">
              <TicketQrCode value={issuedTicket.code} size={156} />
            </div>
          </div>
        </section>
      )}

      {/* Liste des catégories de tickets disponibles */}
      <section aria-labelledby="tickets-list-heading">
        <h2
          id="tickets-list-heading"
          className="font-display text-2xl font-bold text-neutral-950"
        >
          Tickets disponibles
        </h2>
        <p className="mt-1 text-sm text-neutral-600">
          Choisissez votre catégorie et recevez votre QR Code d’accès immédiatement.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {(activeEvent.ticketTiers || []).map((tier) => {
            const remaining = Math.max(0, tier.totalSeats - tier.soldSeats);
            const soldOut = remaining === 0;

            return (
              <div
                key={tier.id}
                className="flex flex-col justify-between rounded-3xl border border-neutral-200 bg-white p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-600">
                      <Ticket className="h-4 w-4" />
                      Pass {tier.name}
                    </span>
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">
                      {remaining} places restantes
                    </span>
                  </div>

                  <p className="mt-3 font-display text-3xl font-extrabold text-neutral-950 tabular-nums">
                    {formatFCFA(tier.price)}
                  </p>
                  {tier.description && (
                    <p className="mt-2 text-sm text-neutral-600">{tier.description}</p>
                  )}
                </div>

                <button
                  type="button"
                  disabled={soldOut}
                  onClick={() => {
                    setSelectedTier(tier);
                    setQuantity(1);
                  }}
                  className={`mt-6 min-h-[48px] w-full rounded-full px-5 py-2.5 text-sm font-bold transition-colors ${
                    soldOut
                      ? 'cursor-not-allowed bg-neutral-200 text-neutral-500'
                      : 'bg-orange-500 text-white hover:bg-orange-600'
                  }`}
                >
                  {soldOut ? 'Complet' : 'Acheter'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Modal achat ticket */}
      {selectedTier && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ticket-modal-title"
        >
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-orange-600">{activeEvent.title}</p>
                <h3
                  id="ticket-modal-title"
                  className="font-display text-xl font-bold text-neutral-950"
                >
                  Acheter Ticket {selectedTier.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTier(null)}
                aria-label="Fermer"
                className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBuySubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="ticket-qty" className="block text-sm font-semibold text-neutral-800">
                  Nombre de billets ({formatFCFA(selectedTier.price)} / place)
                </label>
                <div className="mt-2 flex items-center gap-3">
                  {[1, 2, 3, 5].map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuantity(q)}
                      className={`h-11 flex-1 rounded-xl border text-sm font-bold tabular-nums ${
                        quantity === q
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-800'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-sm font-semibold text-neutral-800">
                  Moyen de paiement
                </span>
                <MobileMoneySelector value={operator} onChange={setOperator} />
              </div>

              <div>
                <label htmlFor="buyer-name" className="block text-xs font-semibold text-neutral-700">
                  Nom sur le billet
                </label>
                <input
                  id="buyer-name"
                  type="text"
                  required
                  value={buyerName}
                  onChange={(e) => setBuyerName(e.target.value)}
                  placeholder="Ex: Amina Ouro"
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="buyer-phone" className="block text-xs font-semibold text-neutral-700">
                  Téléphone {operator} (pour recevoir le QR)
                </label>
                <input
                  id="buyer-phone"
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+228 90 12 34 56"
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 font-mono text-sm tabular-nums"
                />
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-neutral-100 px-4 py-3">
                <span className="text-sm font-medium text-neutral-700">Total</span>
                <span className="font-display text-xl font-extrabold text-neutral-950 tabular-nums">
                  {formatFCFA(selectedTier.price * quantity)}
                </span>
              </div>

              <button
                type="submit"
                className="min-h-[48px] w-full rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-600"
              >
                Payer & Générer mon QR Code
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
