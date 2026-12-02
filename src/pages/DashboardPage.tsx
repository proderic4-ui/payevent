import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  BarChart3,
  Calendar,
  CheckCircle2,
  ChevronDown,
  HeartHandshake,
  MapPin,
  Percent,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Ticket,
  TrendingUp,
  Vote,
  Wallet,
  X,
} from 'lucide-react';
import {
  EventType,
  PayEventItem,
  PaymentOperator,
  Transaction,
  User,
} from '../types/payevent';
import { formatCompactNumber, formatFCFA } from '../services/payeventService';
import { ADMIN_EMAIL } from '../services/supabaseSync';
import { MobileMoneySelector } from '../components/MobileMoneySelector';

interface DashboardPageProps {
  user: User | null;
  promoterEvents: PayEventItem[];
  transactions: Transaction[];
  withdrawnByEvent: Record<string, number>;
  onCreateEventClick: () => void;
  onWithdraw: (
    eventId: string,
    amount: number,
    phone: string,
    operator: PaymentOperator
  ) => string;
  accessDeniedMessage?: string | null;
  onDismissAccessDenied?: () => void;
  onOpenAdminPanel?: () => void;
}

const FRENCH_DAYS = [
  'Dimanche',
  'Lundi',
  'Mardi',
  'Mercredi',
  'Jeudi',
  'Vendredi',
  'Samedi',
];

function getLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DashboardPage({
  user,
  promoterEvents,
  transactions,
  withdrawnByEvent,
  onCreateEventClick,
  onWithdraw,
  accessDeniedMessage,
  onDismissAccessDenied,
  onOpenAdminPanel,
}: DashboardPageProps) {
  const [selectedEventId, setSelectedEventId] = useState<string>(
    promoterEvents[0]?.id || ''
  );
  const [typeFilter, setTypeFilter] = useState<'all' | EventType>('all');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<number>(0);
  const [withdrawPhone, setWithdrawPhone] = useState(user?.phone || '+228 90 45 12 88');
  const [withdrawOperator, setWithdrawOperator] = useState<PaymentOperator>('TMoney');
  const [withdrawReceipt, setWithdrawReceipt] = useState<string | null>(null);

  const visibleEvents = useMemo(() => {
    if (typeFilter === 'all') return promoterEvents;
    return promoterEvents.filter((e) => e.type === typeFilter);
  }, [promoterEvents, typeFilter]);

  useEffect(() => {
    if (visibleEvents.length === 0) {
      setSelectedEventId('');
      return;
    }
    if (!visibleEvents.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(visibleEvents[0].id);
    }
  }, [visibleEvents, selectedEventId]);

  const activeEvent = useMemo(
    () => visibleEvents.find((e) => e.id === selectedEventId) || visibleEvents[0] || null,
    [visibleEvents, selectedEventId]
  );

  // Transactions strictement filtrées pour CET événement uniquement (jamais mélangées)
  const eventTransactions = useMemo(() => {
    if (!activeEvent) return [];
    return transactions.filter((t) => t.eventId === activeEvent.id);
  }, [transactions, activeEvent]);

  const paidEventTransactions = useMemo(
    () => eventTransactions.filter((t) => t.status === 'Payé'),
    [eventTransactions]
  );

  const commissionPercent = activeEvent?.commissionPercent ?? 10;
  const promoterSharePercent = 100 - commissionPercent;

  // Calculs financiers exacts pour CET événement selon sa commission négociée (5% à 20%)
  const eventMetrics = useMemo(() => {
    const totalRevenue = paidEventTransactions.reduce((sum, t) => sum + (t.amount || 0), 0);
    const payEventCommission = Math.round((totalRevenue * commissionPercent) / 100);
    const promoterRevenue = totalRevenue - payEventCommission;
    const totalTransactionsCount = paidEventTransactions.length;

    const alreadyWithdrawn = activeEvent ? withdrawnByEvent[activeEvent.id] || 0 : 0;
    const availableBalance = Math.max(0, promoterRevenue - alreadyWithdrawn);

    const specificUnitsCount =
      activeEvent?.type === 'vote'
        ? paidEventTransactions.reduce((sum, t) => sum + (t.voteCount || 0), 0)
        : activeEvent?.type === 'ticket'
          ? (activeEvent.ticketTiers || []).reduce((sum, tier) => sum + tier.soldSeats, 0)
          : paidEventTransactions.length;

    return {
      totalRevenue,
      promoterRevenue,
      payEventCommission,
      totalTransactionsCount,
      specificUnitsCount,
      availableBalance,
    };
  }, [paidEventTransactions, activeEvent, withdrawnByEvent, commissionPercent]);

  // Graphique "Revenus par jour" : groupé par date (created_at) pour CET événement uniquement
  const dailyRevenues = useMemo(() => {
    const sumsByDate = new Map<string, number>();
    for (const tx of paidEventTransactions) {
      const parsed = new Date(tx.createdAtIso);
      if (!Number.isNaN(parsed.getTime())) {
        const key = getLocalDateKey(parsed);
        sumsByDate.set(key, (sumsByDate.get(key) || 0) + (tx.amount || 0));
      }
    }

    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(today);
      d.setDate(today.getDate() - (6 - i));
      const key = getLocalDateKey(d);
      const dayName = FRENCH_DAYS[d.getDay()];
      const shortDate = d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
      const amount = sumsByDate.get(key) || 0;
      return {
        key,
        dayName,
        shortDate,
        amount,
      };
    });
  }, [paidEventTransactions]);

  const maxDailyRevenue = useMemo(() => {
    const peak = Math.max(0, ...dailyRevenues.map((d) => d.amount));
    return peak > 0 ? peak : 10000;
  }, [dailyRevenues]);

  const peakDailyRevenue = useMemo(
    () => Math.max(0, ...dailyRevenues.map((d) => d.amount)),
    [dailyRevenues]
  );

  const yAxisTicks = useMemo(() => {
    const top = maxDailyRevenue;
    return [top, Math.round(top * 0.66), Math.round(top * 0.33), 0];
  }, [maxDailyRevenue]);

  const handleWithdrawSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!activeEvent) return;
    const cleanAmount = Math.min(eventMetrics.availableBalance, Math.max(500, withdrawAmount));
    if (cleanAmount <= 0) return;
    const ref = onWithdraw(activeEvent.id, cleanAmount, withdrawPhone, withdrawOperator);
    setWithdrawReceipt(
      `Retrait de ${formatFCFA(cleanAmount)} (${activeEvent.title}) envoyé vers ${withdrawPhone} (${withdrawOperator}) · Réf. ${ref}`
    );
    setShowWithdrawModal(false);
  };

  const getTypeBadge = (type: EventType) => {
    if (type === 'vote') return 'VOTE';
    if (type === 'ticket') return 'TICKET';
    return 'CAGNOTTE';
  };

  const getTxTypeLabel = (txType: Transaction['type']) => {
    if (txType === 'Don') return 'Cagnotte';
    return txType;
  };

  return (
    <div className="space-y-8 pb-12">
      {accessDeniedMessage && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-red-800"
        >
          <div className="flex items-center gap-2.5 text-sm font-bold">
            <ShieldAlert className="h-5 w-5 shrink-0 text-red-600" />
            <span>{accessDeniedMessage}</span>
          </div>
          {onDismissAccessDenied && (
            <button
              type="button"
              onClick={onDismissAccessDenied}
              aria-label="Fermer l'alerte"
              className="rounded-full p-1 text-red-700 hover:bg-red-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      )}

      {/* Barre supérieure : Titre Dashboard + Actions + Filtres Type */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-orange-600">
            Dashboard Promoteur {user ? `· ${user.name}` : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
            Revenus & Suivi par Événement
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {user && user.email.trim().toLowerCase() === ADMIN_EMAIL && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-orange-500 px-6 py-2.5 text-sm font-extrabold text-white shadow-md transition-colors hover:bg-orange-600 whitespace-nowrap"
            >
              <ShieldCheck className="h-4 w-4" />
              Panneau Admin
            </button>
          )}

          <button
            type="button"
            onClick={onCreateEventClick}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-neutral-300 bg-white px-5 py-2 text-xs font-bold text-neutral-900 hover:border-neutral-950 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Nouvel événement
          </button>

          <button
            type="button"
            onClick={() => {
              setWithdrawAmount(eventMetrics.availableBalance);
              setShowWithdrawModal(true);
            }}
            disabled={!activeEvent || eventMetrics.availableBalance <= 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-orange-500 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-neutral-300 whitespace-nowrap"
          >
            <ArrowDownToLine className="h-4 w-4" />
            Retirer mes gains
          </button>
        </div>
      </div>

      {/* Filtres par type + Menu déroulant "Choisir mon événement" */}
      {promoterEvents.length > 0 && (
        <section className="flex flex-col gap-4 rounded-3xl border border-neutral-200 bg-neutral-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#0D0D10] p-1"
            role="tablist"
            aria-label="Filtrer mes événements par type"
          >
            {(
              [
                { id: 'all', label: 'Tous' },
                { id: 'vote', label: 'Votes' },
                { id: 'ticket', label: 'Tickets' },
                { id: 'cagnotte', label: 'Cagnottes' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={typeFilter === tab.id}
                onClick={() => setTypeFilter(tab.id)}
                className={`min-h-[36px] rounded-full px-4 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-orange-500 text-white'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1.5 sm:min-w-[320px]">
            <label
              htmlFor="choose-event-select"
              className="text-xs font-bold text-neutral-700"
            >
              Choisir mon événement
            </label>
            <div className="relative">
              <select
                id="choose-event-select"
                value={activeEvent?.id || ''}
                onChange={(e) => setSelectedEventId(e.target.value)}
                disabled={visibleEvents.length === 0}
                className="h-11 w-full appearance-none rounded-full border border-neutral-300 bg-white pr-10 pl-4 text-sm font-bold text-neutral-950 focus:border-orange-500 focus:outline-none disabled:bg-neutral-100"
              >
                {visibleEvents.length === 0 ? (
                  <option value="">Aucun événement dans cette catégorie</option>
                ) : (
                  visibleEvents.map((evt) => (
                    <option key={evt.id} value={evt.id}>
                      {evt.title} ({getTypeBadge(evt.type)})
                    </option>
                  ))
                )}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-neutral-500" />
            </div>
          </div>
        </section>
      )}

      {withdrawReceipt && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4"
        >
          <div className="flex items-center gap-2.5 text-sm font-medium text-emerald-900">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" />
            <span>{withdrawReceipt}</span>
          </div>
          <button
            type="button"
            onClick={() => setWithdrawReceipt(null)}
            className="text-xs font-bold text-emerald-800 hover:underline"
          >
            OK
          </button>
        </div>
      )}

      {/* 1. EN HAUT EN GRAND : NOM DE L'ÉVÉNEMENT + TYPE + DATE + VILLE */}
      {activeEvent ? (
        <section className="rounded-3xl bg-[#0D0D10] p-6 text-white sm:p-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-3.5 py-1 text-xs font-extrabold tracking-wide text-white uppercase">
              {activeEvent.type === 'vote' && <Vote className="h-3.5 w-3.5" />}
              {activeEvent.type === 'ticket' && <Ticket className="h-3.5 w-3.5" />}
              {activeEvent.type === 'cagnotte' && <HeartHandshake className="h-3.5 w-3.5" />}
              {getTypeBadge(activeEvent.type)}
            </span>
            <span className="text-xs font-semibold text-neutral-400">
              Statut :{' '}
              <strong
                className={
                  activeEvent.status === 'Actif' ? 'text-emerald-400' : 'text-amber-400'
                }
              >
                {activeEvent.status}
              </strong>
            </span>
          </div>

          <h2 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
            {activeEvent.title}
          </h2>

          <div className="mt-3 flex flex-wrap items-center gap-5 text-sm text-neutral-300">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-orange-400" />
              {activeEvent.date}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-orange-400" />
              {activeEvent.city}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/15 px-3.5 py-1 text-xs font-bold text-orange-300">
              <Percent className="h-3.5 w-3.5 text-orange-400" />
              Ta commission négociée avec PayEvent : {commissionPercent}%
            </span>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-neutral-200 bg-neutral-50 px-6 py-10 text-center">
          <h2 className="font-display text-xl font-bold text-neutral-950">
            {user
              ? 'Aucun événement créé pour le moment'
              : 'Connectez-vous pour consulter les revenus de vos événements'}
          </h2>
          <p className="mt-1.5 text-sm text-neutral-600">
            Chaque événement dispose de son propre tableau de revenus et de sa commission négociée
            avec PayEvent.
          </p>
          <button
            type="button"
            onClick={onCreateEventClick}
            className="mt-5 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-orange-500 px-6 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
          >
            <Plus className="h-4 w-4" />
            Créer mon événement gratuit
          </button>
        </section>
      )}

      {/* 2. 4 GRANDES CARTES FINANCIÈRES POUR CET ÉVÉNEMENT */}
      <section
        aria-label="Revenus de l'événement sélectionné"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {/* Carte 1 : REVENU TOTAL */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-950 p-5 text-white">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-400">
            <span>REVENU TOTAL</span>
            <Wallet className="h-4 w-4 text-white" />
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
            {formatFCFA(eventMetrics.totalRevenue)}
          </p>
          <p className="mt-1.5 text-xs text-neutral-400">
            100% des transactions payées pour cet événement
          </p>
        </div>

        {/* Carte 2 : REVENU DU PROMOTEUR */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-800">
            <span>REVENU DU PROMOTEUR</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-emerald-700 tabular-nums sm:text-3xl">
            {formatFCFA(eventMetrics.promoterRevenue)}
          </p>
          <p className="mt-1.5 text-xs font-semibold text-emerald-800 tabular-nums">
            {promoterSharePercent}% de {formatFCFA(eventMetrics.totalRevenue)} ={' '}
            {formatFCFA(eventMetrics.promoterRevenue)}
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-700 tabular-nums">
            Disponible au retrait : {formatFCFA(eventMetrics.availableBalance)}
          </p>
        </div>

        {/* Carte 3 : COMMISSION PAYEVENT */}
        <div className="rounded-2xl border border-orange-200 bg-orange-50/80 p-5">
          <div className="flex items-center justify-between text-xs font-bold text-orange-800">
            <span>COMMISSION PAYEVENT ({commissionPercent}%)</span>
            <Percent className="h-4 w-4 text-orange-600" />
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-orange-600 tabular-nums sm:text-3xl">
            {formatFCFA(eventMetrics.payEventCommission)}
          </p>
          <p className="mt-1.5 text-xs font-semibold text-orange-800 tabular-nums">
            {formatFCFA(eventMetrics.totalRevenue)} × {commissionPercent}% ={' '}
            {formatFCFA(eventMetrics.payEventCommission)}
          </p>
          <p className="mt-0.5 text-[11px] text-orange-700">
            Commission négociée : {commissionPercent}%
          </p>
        </div>

        {/* Carte 4 : NOMBRE DE VENTES / VOTES */}
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-bold text-neutral-500">
            <span>
              {activeEvent?.type === 'vote'
                ? 'NOMBRE DE VOTES / VENTES'
                : activeEvent?.type === 'ticket'
                  ? 'NOMBRE DE VENTES (TICKETS)'
                  : activeEvent?.type === 'cagnotte'
                    ? 'NOMBRE DE CONTRIBUTIONS'
                    : 'NOMBRE DE VENTES / VOTES'}
            </span>
            <BarChart3 className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-neutral-950 tabular-nums">
            {formatCompactNumber(eventMetrics.totalTransactionsCount)}
          </p>
          <p className="mt-1.5 text-xs text-neutral-600 tabular-nums">
            {activeEvent?.type === 'vote'
              ? `${formatCompactNumber(eventMetrics.specificUnitsCount)} votes au total · ${eventMetrics.totalTransactionsCount} transaction${eventMetrics.totalTransactionsCount > 1 ? 's' : ''}`
              : activeEvent?.type === 'ticket'
                ? `${formatCompactNumber(eventMetrics.specificUnitsCount)} billets vendus · ${eventMetrics.totalTransactionsCount} transaction${eventMetrics.totalTransactionsCount > 1 ? 's' : ''}`
                : `${eventMetrics.totalTransactionsCount} transaction${eventMetrics.totalTransactionsCount > 1 ? 's' : ''} réussie${eventMetrics.totalTransactionsCount > 1 ? 's' : ''}`}
          </p>
        </div>
      </section>

      {/* 3. GRAPHIQUE "Revenus par jour" (Axe X : Lundi, Mardi... / Axe Y : montant FCFA) */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Revenus par jour {activeEvent ? `· ${activeEvent.title}` : ''}
            </h2>
            <p className="text-xs text-neutral-500">
              Somme des transactions réussies par jour (FCFA) pour cet événement uniquement
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-orange-600 tabular-nums">
            Pic journalier : {formatFCFA(peakDailyRevenue)}
          </span>
        </div>

        <div className="mt-6 flex gap-3">
          {/* Axe Y : Montant en FCFA */}
          <div className="flex h-56 flex-col justify-between pb-8 text-right font-mono text-[11px] text-neutral-500 tabular-nums">
            {yAxisTicks.map((val, idx) => (
              <span key={idx}>{new Intl.NumberFormat('fr-FR').format(val)} F</span>
            ))}
          </div>

          {/* Barres + Axe X : Jours */}
          <div className="relative flex flex-1 flex-col">
            <div className="relative flex h-48 items-end justify-between gap-2 border-b border-l border-neutral-200 px-2 pt-4 sm:gap-4 sm:px-4">
              {/* Lignes repères horizontales */}
              <div className="pointer-events-none absolute inset-x-0 top-4 bottom-0 flex flex-col justify-between">
                <div className="border-t border-dashed border-neutral-100" />
                <div className="border-t border-dashed border-neutral-100" />
                <div className="border-t border-dashed border-neutral-100" />
                <div />
              </div>

              {dailyRevenues.map((day) => {
                const heightPct =
                  day.amount === 0
                    ? 0
                    : Math.max(8, Math.round((day.amount / maxDailyRevenue) * 100));
                return (
                  <div
                    key={day.key}
                    className="group relative z-10 flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                  >
                    <span className="font-mono text-[10px] font-bold text-neutral-700 tabular-nums sm:text-[11px]">
                      {day.amount === 0
                        ? '0'
                        : `${new Intl.NumberFormat('fr-FR').format(day.amount)} F`}
                    </span>
                    <div className="flex w-full max-w-[44px] flex-1 items-end">
                      <div
                        className={`w-full rounded-t-xl transition-colors ${
                          day.amount === 0
                            ? 'bg-neutral-200'
                            : 'bg-neutral-950 group-hover:bg-orange-500'
                        }`}
                        style={{ height: day.amount === 0 ? '4px' : `${heightPct}%` }}
                        title={`${day.dayName} (${day.shortDate}) : ${formatFCFA(day.amount)}`}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Axe X : Noms des jours */}
            <div className="mt-2 flex items-center justify-between gap-2 px-2 sm:gap-4 sm:px-4">
              {dailyRevenues.map((day) => (
                <div key={day.key} className="flex-1 text-center">
                  <span className="block truncate text-[11px] font-bold text-neutral-800 sm:text-xs">
                    {day.dayName}
                  </span>
                  <span className="block font-mono text-[10px] text-neutral-400">
                    {day.shortDate}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 4. TABLEAU "Dernières transactions" POUR CET ÉVÉNEMENT */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Dernières transactions
            </h2>
            <p className="text-xs text-neutral-500">
              {activeEvent
                ? `${eventTransactions.length} transaction${eventTransactions.length > 1 ? 's' : ''} pour « ${activeEvent.title} »`
                : 'Aucune transaction à afficher'}
            </p>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs font-semibold text-neutral-500">
                <th className="py-3 pr-4">Date</th>
                <th className="px-4 py-3">Nom du client</th>
                <th className="px-4 py-3">Téléphone</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Montant</th>
                <th className="py-3 pl-4 text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {eventTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-neutral-500">
                    Aucune transaction enregistrée pour cet événement pour le moment.
                  </td>
                </tr>
              ) : (
                eventTransactions.map((tx) => (
                  <tr key={tx.id} className="hover:bg-neutral-50">
                    <td className="py-3.5 pr-4 font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                      {tx.date}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-neutral-950">
                      {tx.payerName}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-neutral-600 tabular-nums">
                      {tx.phone}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-orange-600">
                      {getTxTypeLabel(tx.type)} · {tx.operator}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-neutral-950 tabular-nums">
                      {formatFCFA(tx.amount)}
                    </td>
                    <td className="py-3.5 pl-4 text-right text-xs font-bold">
                      <span
                        className={
                          tx.status === 'Payé' ? 'text-emerald-700' : 'text-red-600'
                        }
                      >
                        {tx.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Retirer mes gains (scopé à l'événement sélectionné) */}
      {showWithdrawModal && activeEvent && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="withdraw-title"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-orange-600">
                  Virement Mobile Money · {activeEvent.title}
                </p>
                <h3 id="withdraw-title" className="font-display text-xl font-bold text-neutral-950">
                  Retirer mes gains
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWithdrawModal(false)}
                aria-label="Fermer"
                className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="mt-5 space-y-4">
              <div className="rounded-2xl bg-emerald-50 px-4 py-3">
                <p className="text-xs font-semibold text-emerald-800">
                  Revenu promoteur disponible ({promoterSharePercent}%)
                </p>
                <p className="font-display text-2xl font-extrabold text-emerald-700 tabular-nums">
                  {formatFCFA(eventMetrics.availableBalance)}
                </p>
              </div>

              <div>
                <label htmlFor="wd-amount" className="block text-xs font-semibold text-neutral-700">
                  Montant à retirer (FCFA)
                </label>
                <input
                  id="wd-amount"
                  type="number"
                  min={500}
                  max={eventMetrics.availableBalance}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(Number(e.target.value) || 0)}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 font-mono text-base font-bold tabular-nums"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold text-neutral-700">
                  Compte de réception
                </span>
                <MobileMoneySelector value={withdrawOperator} onChange={setWithdrawOperator} />
              </div>

              <div>
                <label htmlFor="wd-phone" className="block text-xs font-semibold text-neutral-700">
                  Numéro bénéficiaire (+228)
                </label>
                <input
                  id="wd-phone"
                  type="tel"
                  required
                  value={withdrawPhone}
                  onChange={(e) => setWithdrawPhone(e.target.value)}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 font-mono text-sm tabular-nums"
                />
              </div>

              <button
                type="submit"
                className="min-h-[48px] w-full rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
              >
                Confirmer le retrait
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
