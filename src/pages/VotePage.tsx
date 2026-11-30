import { FormEvent, useMemo, useState } from 'react';
import { CheckCircle2, MapPin, Plus, Trophy, Users, X } from 'lucide-react';
import { Candidate, PayEventItem, PaymentOperator } from '../types/payevent';
import { formatCompactNumber, formatFCFA } from '../services/payeventService';
import { CandidateAvatar } from '../components/CandidateAvatar';
import { MobileMoneySelector } from '../components/MobileMoneySelector';

interface VotePageProps {
  events: PayEventItem[];
  selectedEventId: string;
  onSelectEvent: (eventId: string) => void;
  onProcessVote: (payload: {
    eventId: string;
    candidateId: string;
    voteCount: number;
    payerName: string;
    phone: string;
    operator: PaymentOperator;
  }) => void;
  onAddCandidate: (eventId: string, candidate: { name: string; number: string }) => void;
  onCreateEventClick: () => void;
}

export function VotePage({
  events,
  selectedEventId,
  onSelectEvent,
  onProcessVote,
  onAddCandidate,
  onCreateEventClick,
}: VotePageProps) {
  const voteEvents = useMemo(() => events.filter((e) => e.type === 'vote'), [events]);
  const activeEvent =
    voteEvents.find((e) => e.id === selectedEventId) || voteEvents[0];

  const [activeCandidate, setActiveCandidate] = useState<Candidate | null>(null);
  const [voteCount, setVoteCount] = useState<number>(5);
  const [payerName, setPayerName] = useState('');
  const [phone, setPhone] = useState('+228 ');
  const [operator, setOperator] = useState<PaymentOperator>('TMoney');
  const [paymentReceipt, setPaymentReceipt] = useState<{
    candidateName: string;
    votes: number;
    amount: number;
    operator: PaymentOperator;
  } | null>(null);

  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [quickName, setQuickName] = useState('');
  const [quickNumber, setQuickNumber] = useState('');

  const sortedCandidates = useMemo(() => {
    if (!activeEvent?.candidates) return [];
    return [...activeEvent.candidates].sort((a, b) => b.votes - a.votes);
  }, [activeEvent]);

  const totalEventVotes = useMemo(
    () => sortedCandidates.reduce((sum, c) => sum + c.votes, 0),
    [sortedCandidates]
  );

  if (!activeEvent) {
    return (
      <div className="rounded-3xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
        <p className="text-base font-semibold text-neutral-900 sm:text-lg">
          Aucun événement de vote pour le moment
        </p>
        <button
          type="button"
          onClick={onCreateEventClick}
          className="mt-5 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-orange-500 px-7 py-3 font-display text-sm font-bold text-white transition-colors hover:bg-orange-600"
        >
          <Plus className="h-4 w-4" />
          Créer mon événement gratuit
        </button>
      </div>
    );
  }

  const unitPrice = activeEvent.votePrice || 100;

  const handleVoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeCandidate) return;

    const cleanVotes = Math.max(1, voteCount);
    onProcessVote({
      eventId: activeEvent.id,
      candidateId: activeCandidate.id,
      voteCount: cleanVotes,
      payerName: payerName.trim() || 'Supporter',
      phone: phone.trim() || '+228 90 00 00 00',
      operator,
    });

    setPaymentReceipt({
      candidateName: activeCandidate.name,
      votes: cleanVotes,
      amount: cleanVotes * unitPrice,
      operator,
    });
    setActiveCandidate(null);
  };

  const handleQuickAddCandidate = (e: FormEvent) => {
    e.preventDefault();
    if (!quickName.trim()) return;
    onAddCandidate(activeEvent.id, {
      name: quickName.trim(),
      number:
        quickNumber.trim() ||
        String((activeEvent.candidates?.length || 0) + 1).padStart(2, '0'),
    });
    setQuickName('');
    setQuickNumber('');
    setShowQuickAdd(false);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Sélecteur de concours s'il y en a plusieurs */}
      {voteEvents.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          {voteEvents.map((evt) => (
            <button
              key={evt.id}
              type="button"
              onClick={() => onSelectEvent(evt.id)}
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

      {/* En-tête de l'événement de vote */}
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

          <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-neutral-500">
                <span className="font-semibold text-orange-600">Vote en direct</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" />
                  {activeEvent.city}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeEvent.date}</span>
              </div>

              <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-4xl">
                {activeEvent.title}
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-neutral-600 sm:text-base">
                {activeEvent.description}
              </p>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-4 border-t border-neutral-100 pt-5">
              <div>
                <p className="text-xs text-neutral-500">Candidats</p>
                <p className="mt-0.5 font-display text-xl font-bold text-neutral-950 tabular-nums">
                  {activeEvent.candidates?.length || 0}
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Prix du vote</p>
                <p className="mt-0.5 font-display text-xl font-bold text-orange-600 tabular-nums">
                  {unitPrice} F
                </p>
              </div>
              <div>
                <p className="text-xs text-neutral-500">Total votes</p>
                <p className="mt-0.5 font-display text-xl font-bold text-neutral-950 tabular-nums">
                  {formatCompactNumber(totalEventVotes)}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Confirmation de paiement */}
      {paymentReceipt && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
            <div>
              <p className="text-sm font-bold text-emerald-950">
                Paiement confirmé via {paymentReceipt.operator} !
              </p>
              <p className="text-xs text-emerald-800 sm:text-sm">
                +{paymentReceipt.votes} vote{paymentReceipt.votes > 1 ? 's' : ''} attribué
                {paymentReceipt.votes > 1 ? 's' : ''} à <strong>{paymentReceipt.candidateName}</strong> (
                {formatFCFA(paymentReceipt.amount)}). Le classement a été mis à jour en direct.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPaymentReceipt(null)}
            className="self-end rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-emerald-900 sm:self-center"
          >
            Fermer
          </button>
        </div>
      )}

      {/* Classement en direct */}
      <section className="rounded-3xl bg-[#0D0D10] p-6 text-white sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-orange-400" />
            <h2 className="font-display text-lg font-bold sm:text-xl">
              Classement en direct
            </h2>
          </div>
          <span className="text-xs font-medium text-neutral-400 tabular-nums">
            {formatCompactNumber(totalEventVotes)} votes enregistrés
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {sortedCandidates.slice(0, 5).map((cand, index) => {
            const pct = totalEventVotes > 0 ? Math.round((cand.votes / totalEventVotes) * 100) : 0;
            return (
              <div
                key={cand.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-neutral-900 p-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums ${
                      index === 0
                        ? 'bg-orange-500 text-white'
                        : 'bg-neutral-800 text-neutral-300'
                    }`}
                  >
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-white">{cand.name}</p>
                    <p className="font-mono text-xs text-neutral-400 tabular-nums">
                      #{cand.number} · {formatCompactNumber(cand.votes)} ({pct}%)
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Grille des 20 candidats */}
      <section aria-labelledby="candidates-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="candidates-heading"
              className="font-display text-2xl font-bold text-neutral-950"
            >
              Tous les candidats ({activeEvent.candidates?.length || 0})
            </h2>
            <p className="text-sm text-neutral-600">
              Sélectionnez votre candidat(e) et payez par Flooz, TMoney ou Moov Money.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowQuickAdd((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-orange-500 hover:text-orange-600"
          >
            <Plus className="h-3.5 w-3.5" />
            Ajouter un candidat
          </button>
        </div>

        {showQuickAdd && (
          <form
            onSubmit={handleQuickAddCandidate}
            className="mt-4 flex flex-col gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 sm:flex-row sm:items-end"
          >
            <div className="sm:w-28">
              <label className="block text-xs font-medium text-neutral-600">Numéro</label>
              <input
                type="text"
                value={quickNumber}
                onChange={(e) => setQuickNumber(e.target.value)}
                placeholder={String((activeEvent.candidates?.length || 0) + 1).padStart(2, '0')}
                className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 font-mono text-sm"
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-neutral-600">
                Nom complet du candidat
              </label>
              <input
                type="text"
                required
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="Ex: Akoua Djibril"
                className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm"
              />
            </div>
            <button
              type="submit"
              className="h-11 rounded-full bg-neutral-950 px-5 text-xs font-bold text-white hover:bg-orange-500"
            >
              Enregistrer
            </button>
          </form>
        )}

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {(activeEvent.candidates || []).map((cand) => {
            const rank = sortedCandidates.findIndex((c) => c.id === cand.id) + 1;
            return (
              <article
                key={cand.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors hover:border-orange-400"
              >
                <div className="aspect-square w-full overflow-hidden bg-neutral-100">
                  <CandidateAvatar
                    name={cand.name}
                    number={cand.number}
                    photo={cand.photo}
                    accentColor={cand.accentColor}
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-neutral-500">
                      <span className="font-mono font-bold text-orange-600 tabular-nums">
                        N° {cand.number}
                      </span>
                      <span className="tabular-nums">Rang #{rank}</span>
                    </div>
                    <h3 className="mt-1 font-display text-base font-bold text-neutral-950">
                      {cand.name}
                    </h3>
                    {cand.city && (
                      <p className="text-xs text-neutral-500">{cand.city}</p>
                    )}
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs text-neutral-600">
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-neutral-400" />
                        Votes
                      </span>
                      <span className="font-mono font-bold text-neutral-950 tabular-nums">
                        {formatCompactNumber(cand.votes)}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveCandidate(cand);
                        setVoteCount(5);
                      }}
                      className="mt-3 min-h-[44px] w-full rounded-full bg-orange-500 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
                    >
                      Voter
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Modal de paiement Mobile Money pour Voter */}
      {activeCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="vote-modal-title"
        >
          <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 overflow-hidden rounded-full">
                  <CandidateAvatar
                    name={activeCandidate.name}
                    number={activeCandidate.number}
                    photo={activeCandidate.photo}
                    accentColor={activeCandidate.accentColor}
                    size="sm"
                  />
                </div>
                <div>
                  <p className="font-mono text-xs font-bold text-orange-600">
                    Candidate N° {activeCandidate.number}
                  </p>
                  <h3 id="vote-modal-title" className="font-display text-lg font-bold text-neutral-950">
                    Voter pour {activeCandidate.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveCandidate(null)}
                aria-label="Fermer"
                className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleVoteSubmit} className="mt-5 space-y-4">
              {/* Nombre de votes */}
              <div>
                <span className="block text-sm font-semibold text-neutral-800">
                  Nombre de votes ({unitPrice} F / vote)
                </span>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {[1, 5, 10, 25, 50].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => setVoteCount(qty)}
                      className={`h-11 rounded-xl border text-sm font-bold tabular-nums transition-colors ${
                        voteCount === qty
                          ? 'border-orange-500 bg-orange-500 text-white'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-800 hover:border-neutral-400'
                      }`}
                    >
                      {qty}
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center justify-between gap-3">
                  <label htmlFor="custom-votes" className="text-xs text-neutral-600">
                    Ou quantité personnalisée :
                  </label>
                  <input
                    id="custom-votes"
                    type="number"
                    min={1}
                    max={5000}
                    value={voteCount}
                    onChange={(e) => setVoteCount(Math.max(1, Number(e.target.value) || 1))}
                    className="h-10 w-24 rounded-xl border border-neutral-300 px-3 text-right font-mono text-sm font-bold tabular-nums"
                  />
                </div>
              </div>

              {/* Opérateur Mobile Money */}
              <div>
                <span className="mb-2 block text-sm font-semibold text-neutral-800">
                  Moyen de paiement
                </span>
                <MobileMoneySelector value={operator} onChange={setOperator} />
              </div>

              {/* Coordonnées payeur */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="voter-name" className="block text-xs font-semibold text-neutral-700">
                    Votre nom
                  </label>
                  <input
                    id="voter-name"
                    type="text"
                    required
                    value={payerName}
                    onChange={(e) => setPayerName(e.target.value)}
                    placeholder="Ex: Kodjo"
                    className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="voter-phone" className="block text-xs font-semibold text-neutral-700">
                    Numéro {operator}
                  </label>
                  <input
                    id="voter-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+228 90 12 34 56"
                    className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-neutral-100 px-4 py-3">
                <span className="text-sm font-medium text-neutral-700">Total à payer</span>
                <span className="font-display text-xl font-extrabold text-neutral-950 tabular-nums">
                  {formatFCFA(voteCount * unitPrice)}
                </span>
              </div>

              <button
                type="submit"
                className="min-h-[48px] w-full rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-600"
              >
                Payer {formatFCFA(voteCount * unitPrice)} via {operator}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
