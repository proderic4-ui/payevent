import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  CheckCircle2,
  Plus,
  Ticket,
  TrendingUp,
  Vote,
  Wallet,
  X,
} from 'lucide-react';
import { DashboardData, PaymentOperator, User } from '../types/payevent';
import { formatCompactNumber, formatFCFA } from '../services/payeventService';
import { MobileMoneySelector } from '../components/MobileMoneySelector';

interface DashboardPageProps {
  user: User | null;
  dashboard: DashboardData;
  onCreateEventClick: () => void;
  onWithdraw: (amount: number, phone: string, operator: PaymentOperator) => string;
}

export function DashboardPage({
  user,
  dashboard,
  onCreateEventClick,
  onWithdraw,
}: DashboardPageProps) {
  const [txFilter, setTxFilter] = useState<'Tous' | 'Vote' | 'Don' | 'Ticket'>('Tous');
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState<number>(dashboard.availableBalance);
  const [withdrawPhone, setWithdrawPhone] = useState(user?.phone || '+228 90 45 12 88');
  const [withdrawOperator, setWithdrawOperator] = useState<PaymentOperator>('TMoney');
  const [withdrawReceipt, setWithdrawReceipt] = useState<string | null>(null);

  const filteredTx = useMemo(() => {
    if (txFilter === 'Tous') return dashboard.transactions;
    return dashboard.transactions.filter((tx) => tx.type === txFilter);
  }, [dashboard.transactions, txFilter]);

  const peakDailyVotes = useMemo(
    () => Math.max(0, ...dashboard.votesByDay.map((d) => d.votes)),
    [dashboard.votesByDay]
  );
  const maxDailyVotes = Math.max(1, peakDailyVotes);

  const handleWithdrawSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanAmount = Math.min(dashboard.availableBalance, Math.max(500, withdrawAmount));
    if (cleanAmount <= 0) return;
    const ref = onWithdraw(cleanAmount, withdrawPhone, withdrawOperator);
    setWithdrawReceipt(
      `Retrait de ${formatFCFA(cleanAmount)} envoyé vers ${withdrawPhone} (${withdrawOperator}) · Réf. ${ref}`
    );
    setShowWithdrawModal(false);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* En-tête Dashboard */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-orange-600">
            Dashboard Promoteur {user ? `· ${user.name}` : ''}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-neutral-950 sm:text-3xl">
            Tableau de bord & Revenus
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Suivez vos votes, cagnottes, ventes de tickets et encaissements en direct.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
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
              setWithdrawAmount(dashboard.availableBalance);
              setShowWithdrawModal(true);
            }}
            disabled={dashboard.availableBalance <= 0}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-orange-500 px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-neutral-300 whitespace-nowrap"
          >
            <ArrowDownToLine className="h-4 w-4" />
            Retirer mes gains
          </button>
        </div>
      </div>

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

      {/* 4 Cartes KPI */}
      <section aria-label="Indicateurs clés" className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
            <span>Total Votes</span>
            <Vote className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-neutral-950 tabular-nums">
            {formatCompactNumber(dashboard.totalVotes)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Tous concours actifs</p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-neutral-950 p-5 text-white">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-400">
            <span>Total Argent</span>
            <Wallet className="h-4 w-4 text-orange-400" />
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-white tabular-nums sm:text-3xl">
            {formatFCFA(dashboard.totalMoney)}
          </p>
          <p className="mt-1 text-xs text-orange-400 tabular-nums">
            Disponible : {formatFCFA(dashboard.availableBalance)}
          </p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
            <span>Total Tickets Vendus</span>
            <Ticket className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-3 font-display text-3xl font-extrabold text-neutral-950 tabular-nums">
            {formatCompactNumber(dashboard.totalTicketsSold)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Billets QR générés</p>
        </div>

        <div className="rounded-2xl border border-neutral-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-semibold text-neutral-500">
            <span>Total Cagnotte</span>
            <TrendingUp className="h-4 w-4 text-orange-500" />
          </div>
          <p className="mt-3 font-display text-2xl font-extrabold text-neutral-950 tabular-nums sm:text-3xl">
            {formatFCFA(dashboard.totalCagnotte)}
          </p>
          <p className="mt-1 text-xs text-neutral-500">Dons solidaires cumulés</p>
        </div>
      </section>

      {/* Graphique simple des votes par jour */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Votes par jour (7 derniers jours)
            </h2>
            <p className="text-xs text-neutral-500">
              Mise à jour instantanée à chaque vote confirmé
            </p>
          </div>
          <span className="font-mono text-xs font-semibold text-orange-600 tabular-nums">
            Pic : {formatCompactNumber(peakDailyVotes)} votes
          </span>
        </div>

        <div className="mt-6 flex h-52 items-end justify-between gap-2 border-b border-neutral-200 pt-6 sm:gap-4">
          {dashboard.votesByDay.map((stat) => {
            const heightPct = stat.votes === 0 ? 0 : Math.max(8, Math.round((stat.votes / maxDailyVotes) * 100));
            return (
              <div
                key={stat.day}
                className="group flex h-full flex-1 flex-col items-center justify-end gap-2"
              >
                <span className="font-mono text-[11px] font-semibold text-neutral-600 tabular-nums">
                  {formatCompactNumber(stat.votes)}
                </span>
                <div className="flex w-full max-w-[44px] flex-1 items-end">
                  <div
                    className={`w-full rounded-t-xl transition-colors ${
                      stat.votes === 0
                        ? 'bg-neutral-200'
                        : 'bg-neutral-900 group-hover:bg-orange-500'
                    }`}
                    style={{ height: stat.votes === 0 ? '4px' : `${heightPct}%` }}
                    title={`${stat.day} : ${stat.votes} votes`}
                  />
                </div>
                <span className="pb-2 text-xs font-semibold text-neutral-600">{stat.day}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Tableau des transactions en direct */}
      <section className="rounded-3xl border border-neutral-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-neutral-950">
              Transactions en direct
            </h2>
            <p className="text-xs text-neutral-500">
              {filteredTx.length} opération{filteredTx.length > 1 ? 's' : ''} affichée
              {filteredTx.length > 1 ? 's' : ''}
            </p>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-neutral-100 p-1">
            {(['Tous', 'Vote', 'Don', 'Ticket'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setTxFilter(tab)}
                className={`min-h-[34px] rounded-full px-3.5 py-1 text-xs font-semibold transition-colors ${
                  txFilter === tab
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-neutral-200 text-xs font-semibold text-neutral-500">
                <th className="py-3 pr-4">Nom</th>
                <th className="px-4 py-3">Téléphone</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Détails</th>
                <th className="px-4 py-3 text-right">Montant</th>
                <th className="py-3 pl-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredTx.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-neutral-500">
                    Aucune transaction enregistrée pour le moment.
                  </td>
                </tr>
              ) : (
                filteredTx.map((tx) => (
                  <tr key={tx.id} className="hover:bg-neutral-50">
                    <td className="py-3.5 pr-4 font-semibold text-neutral-950">
                      {tx.payerName}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-neutral-600 tabular-nums">
                      {tx.phone}
                    </td>
                    <td className="px-4 py-3.5 text-xs font-semibold text-orange-600">
                      {tx.type} · {tx.operator}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-neutral-600">{tx.details}</td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-neutral-950 tabular-nums">
                      {formatFCFA(tx.amount)}
                    </td>
                    <td className="py-3.5 pl-4 text-right font-mono text-xs text-neutral-500 tabular-nums whitespace-nowrap">
                      {tx.date}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal Retirer mes gains */}
      {showWithdrawModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="withdraw-title"
        >
          <div className="w-full max-w-md rounded-t-3xl bg-white p-6 sm:rounded-3xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-orange-600">Virement Mobile Money</p>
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
              <div className="rounded-2xl bg-neutral-100 px-4 py-3">
                <p className="text-xs text-neutral-600">Solde disponible</p>
                <p className="font-display text-2xl font-extrabold text-neutral-950 tabular-nums">
                  {formatFCFA(dashboard.availableBalance)}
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
                  max={dashboard.availableBalance}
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
