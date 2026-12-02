import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  ChevronDown,
  ChevronUp,
  Coins,
  Edit3,
  HeartHandshake,
  LayoutDashboard,
  Lock,
  Plus,
  RefreshCw,
  ShieldCheck,
  Ticket,
  Trash2,
  Trophy,
  Upload,
  Users,
  Vote,
  X,
} from 'lucide-react';
import {
  Candidate,
  EventStatus,
  EventType,
  IssuedTicket,
  PayEventItem,
  TicketTier,
  Transaction,
  User,
  UserStatus,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types/payevent';
import { formatCompactNumber, formatFCFA } from '../services/payeventService';

type PanelTab =
  | 'dashboard'
  | 'events_tickets'
  | 'votes'
  | 'cagnottes'
  | 'finances'
  | 'users';

interface AdminBottomPanelProps {
  adminEmail: string;
  users: User[];
  events: PayEventItem[];
  transactions: Transaction[];
  issuedTickets: IssuedTicket[];
  withdrawals: WithdrawalRequest[];
  supabaseError: string | null;
  onRefreshSupabase: () => void;

  // Actions Événements / Votes / Cagnottes / Tickets
  onCreateAdminEvent: (payload: {
    title: string;
    type: EventType;
    city: string;
    date: string;
    description: string;
    votePrice?: number;
    candidates?: Array<{ name: string; number: string; photo?: string }>;
    goalAmount?: number;
    ticketTiers?: Array<{ name: string; price: number; totalSeats: number; description?: string }>;
  }) => void;
  onUpdateEventStatus: (eventId: string, status: EventStatus) => void;
  onEditEvent: (
    eventId: string,
    updates: {
      title: string;
      description: string;
      city: string;
      date: string;
      votePrice?: number;
      goalAmount?: number;
      ticketTiers?: TicketTier[];
      candidates?: Candidate[];
    }
  ) => void;
  onDeleteEvent: (eventId: string) => void;
  onAddCandidate: (
    eventId: string,
    candidate: { name: string; number: string; photo?: string }
  ) => void;
  onDeleteCandidate: (eventId: string, candidateId: string) => void;

  // Actions Cagnottes Retraits
  onUpdateWithdrawalStatus: (withdrawalId: string, status: WithdrawalStatus) => void;

  // Actions Utilisateurs
  onUpdateUserStatus: (userId: string, status: UserStatus) => void;
}

export function AdminBottomPanel({
  adminEmail,
  users,
  events,
  transactions,
  issuedTickets,
  withdrawals,
  supabaseError,
  onRefreshSupabase,
  onCreateAdminEvent,
  onUpdateEventStatus,
  onEditEvent,
  onDeleteEvent,
  onAddCandidate,
  onDeleteCandidate,
  onUpdateWithdrawalStatus,
  onUpdateUserStatus,
}: AdminBottomPanelProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<PanelTab>('dashboard');

  // === États Événements & Tickets ===
  const [showCreateEventForm, setShowCreateEventForm] = useState(false);
  const [newEvtTitle, setNewEvtTitle] = useState('');
  const [newEvtCity, setNewEvtCity] = useState('Lomé');
  const [newEvtDate, setNewEvtDate] = useState('2026-12-30');
  const [newEvtDesc, setNewEvtDesc] = useState('');
  const [newEvtTiers, setNewEvtTiers] = useState<TicketTier[]>([
    { id: 't1', name: 'Standard', price: 2000, totalSeats: 200, soldSeats: 0, description: 'Accès général' },
    { id: 't2', name: 'VIP', price: 5000, totalSeats: 80, soldSeats: 0, description: 'Zone VIP' },
  ]);
  const [editingTicketEvent, setEditingTicketEvent] = useState<PayEventItem | null>(null);
  const [buyersEventFilter, setBuyersEventFilter] = useState<string>('all');

  // === États Votes ===
  const [showCreateVoteForm, setShowCreateVoteForm] = useState(false);
  const [voteTitle, setVoteTitle] = useState('');
  const [voteCity, setVoteCity] = useState('Kpalimé');
  const [voteDate, setVoteDate] = useState('2026-12-25');
  const [voteUnitPrice, setVoteUnitPrice] = useState<number>(100);
  const [selectedVoteId, setSelectedVoteId] = useState<string>('');
  const [candNum, setCandNum] = useState('');
  const [candName, setCandName] = useState('');
  const [candPhoto, setCandPhoto] = useState('');
  const [editingVoteEvent, setEditingVoteEvent] = useState<PayEventItem | null>(null);

  // === États Cagnottes ===
  const [showCreateCagnotteForm, setShowCreateCagnotteForm] = useState(false);
  const [cagTitle, setCagTitle] = useState('');
  const [cagCity, setCagCity] = useState('Kara');
  const [cagDate, setCagDate] = useState('2026-12-31');
  const [cagGoal, setCagGoal] = useState<number>(500000);
  const [cagDesc, setCagDesc] = useState('');
  const [editingCagnotte, setEditingCagnotte] = useState<PayEventItem | null>(null);
  const [selectedCagContributionsId, setSelectedCagContributionsId] = useState<string>('all');

  // === États Finances ===
  const [financeTypeFilter, setFinanceTypeFilter] = useState<'all' | 'Ticket' | 'Vote' | 'Don'>('all');
  const [financeDateFilter, setFinanceDateFilter] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
  const [customDate, setCustomDate] = useState('');

  // === Calculs réels Tableau de bord ===
  const stats = useMemo(() => {
    const paidTxs = transactions.filter((t) => t.status === 'Payé');
    const totalTicketsSold = events
      .filter((e) => e.type === 'ticket')
      .reduce(
        (sum, e) =>
          sum + (e.ticketTiers || []).reduce((s, tier) => s + (tier.soldSeats || 0), 0),
        0
      );
    const totalVotes = events
      .filter((e) => e.type === 'vote')
      .reduce(
        (sum, e) =>
          sum + (e.candidates || []).reduce((s, cand) => s + (cand.votes || 0), 0),
        0
      );
    const totalCagnottesCollected = events
      .filter((e) => e.type === 'cagnotte')
      .reduce((sum, e) => sum + (e.collectedAmount || 0), 0);
    const totalRevenues = paidTxs.reduce((sum, t) => sum + t.amount, 0);

    return {
      totalTicketsSold,
      totalVotes,
      totalCagnottesCollected,
      totalRevenues,
    };
  }, [events, transactions]);

  const ticketEvents = useMemo(
    () => events.filter((e) => e.type === 'ticket' || e.type === 'vote' || e.type === 'cagnotte'),
    [events]
  );

  const voteEvents = useMemo(() => events.filter((e) => e.type === 'vote'), [events]);
  const activeVoteEvent = useMemo(
    () => voteEvents.find((e) => e.id === selectedVoteId) || voteEvents[0] || null,
    [voteEvents, selectedVoteId]
  );

  const cagnotteEvents = useMemo(() => events.filter((e) => e.type === 'cagnotte'), [events]);

  const ticketBuyers = useMemo(() => {
    const ticketTxs = transactions.filter((t) => t.type === 'Ticket');
    if (buyersEventFilter === 'all') return ticketTxs;
    return ticketTxs.filter((t) => t.eventId === buyersEventFilter);
  }, [transactions, buyersEventFilter]);

  const cagnotteContributions = useMemo(() => {
    const dons = transactions.filter((t) => t.type === 'Don');
    if (selectedCagContributionsId === 'all') return dons;
    return dons.filter((t) => t.eventId === selectedCagContributionsId);
  }, [transactions, selectedCagContributionsId]);

  const filteredFinances = useMemo(() => {
    const now = new Date();
    return transactions.filter((tx) => {
      if (financeTypeFilter !== 'all' && tx.type !== financeTypeFilter) return false;
      if (financeDateFilter === 'all') return true;
      const td = new Date(tx.createdAtIso);
      if (Number.isNaN(td.getTime())) return true;
      if (financeDateFilter === 'today') {
        return (
          td.getDate() === now.getDate() &&
          td.getMonth() === now.getMonth() &&
          td.getFullYear() === now.getFullYear()
        );
      }
      if (financeDateFilter === 'week') {
        return now.getTime() - td.getTime() <= 7 * 24 * 60 * 60 * 1000;
      }
      if (financeDateFilter === 'month') {
        return now.getTime() - td.getTime() <= 31 * 24 * 60 * 60 * 1000;
      }
      if (financeDateFilter === 'custom' && customDate) {
        const yyyyMmDd = td.toISOString().slice(0, 10);
        return yyyyMmDd === customDate;
      }
      return true;
    });
  }, [transactions, financeTypeFilter, financeDateFilter, customDate]);

  const handleCandidatePhotoFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCandPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleCreateTicketEventSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newEvtTitle.trim()) return;
    onCreateAdminEvent({
      title: newEvtTitle.trim(),
      type: 'ticket',
      city: newEvtCity.trim() || 'Lomé',
      date: newEvtDate,
      description: newEvtDesc.trim() || `Billetterie officielle ${newEvtTitle.trim()}.`,
      ticketTiers: newEvtTiers.map((t) => ({
        name: t.name,
        price: t.price,
        totalSeats: t.totalSeats,
        description: t.description,
      })),
    });
    setNewEvtTitle('');
    setNewEvtDesc('');
    setShowCreateEventForm(false);
  };

  const handleCreateVoteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!voteTitle.trim()) return;
    onCreateAdminEvent({
      title: voteTitle.trim(),
      type: 'vote',
      city: voteCity.trim() || 'Kpalimé',
      date: voteDate,
      description: `Concours de vote en direct : ${voteTitle.trim()}.`,
      votePrice: voteUnitPrice,
      candidates: [],
    });
    setVoteTitle('');
    setShowCreateVoteForm(false);
  };

  const handleCreateCagnotteSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!cagTitle.trim()) return;
    onCreateAdminEvent({
      title: cagTitle.trim(),
      type: 'cagnotte',
      city: cagCity.trim() || 'Kara',
      date: cagDate,
      description: cagDesc.trim() || `Cagnotte solidaire ${cagTitle.trim()}.`,
      goalAmount: cagGoal,
    });
    setCagTitle('');
    setCagDesc('');
    setShowCreateCagnotteForm(false);
  };

  const tabs: Array<{ id: PanelTab; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Tableau de bord', Icon: LayoutDashboard },
    { id: 'events_tickets', label: 'Événements et tickets', Icon: Ticket },
    { id: 'votes', label: 'Votes', Icon: Vote },
    { id: 'cagnottes', label: 'Cagnottes', Icon: HeartHandshake },
    { id: 'finances', label: 'Finances', Icon: Coins },
    { id: 'users', label: 'Utilisateurs', Icon: Users },
  ];

  return (
    <div
      className="fixed right-0 bottom-0 left-0 z-50 border-t border-neutral-800 bg-[#0D0D10] text-white shadow-2xl"
      role="region"
      aria-label="Panneau d'administration PayEvent"
    >
      {/* PANNEAU OUVERT AU-DESSUS DE LA BARRE */}
      {isOpen && (
        <div className="mx-auto flex max-h-[78vh] max-w-7xl flex-col border-b border-neutral-800 bg-[#121216]">
          {/* En-tête du panneau ouvert */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </span>
              <span className="text-xs font-medium text-neutral-300">{adminEmail}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefreshSupabase}
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:border-orange-500"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Actualiser
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="inline-flex items-center gap-1 rounded-full bg-neutral-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-neutral-700"
              >
                Réduire
                <ChevronDown className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Onglets responsive */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-neutral-800 bg-[#0D0D10] px-4 py-2 sm:px-6">
            {tabs.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`inline-flex min-h-[38px] shrink-0 items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-orange-500 text-white'
                      : 'text-neutral-300 hover:bg-neutral-800 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              );
            })}
          </div>

          {/* Contenu scrollable du panneau */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6">
            {supabaseError && (
              <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-950/50 px-4 py-2.5 text-xs text-amber-200">
                <strong>Supabase :</strong> {supabaseError}
              </div>
            )}

            {/* 1. TABLEAU DE BORD */}
            {activeTab === 'dashboard' && (
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-2xl border border-neutral-800 bg-[#1A1A20] p-4">
                    <p className="text-xs font-medium text-neutral-400">Tickets vendus</p>
                    <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
                      {formatCompactNumber(stats.totalTicketsSold)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-neutral-800 bg-[#1A1A20] p-4">
                    <p className="text-xs font-medium text-neutral-400">Total des votes</p>
                    <p className="mt-2 font-display text-3xl font-extrabold text-white tabular-nums">
                      {formatCompactNumber(stats.totalVotes)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-neutral-800 bg-[#1A1A20] p-4">
                    <p className="text-xs font-medium text-neutral-400">Collecté en cagnottes</p>
                    <p className="mt-2 font-display text-2xl font-extrabold text-white tabular-nums">
                      {formatFCFA(stats.totalCagnottesCollected)}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-orange-500/40 bg-[#1F1712] p-4">
                    <p className="text-xs font-medium text-orange-300">Revenus totaux</p>
                    <p className="mt-2 font-display text-2xl font-extrabold text-orange-400 tabular-nums">
                      {formatFCFA(stats.totalRevenues)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs text-neutral-300">
                  <div className="rounded-2xl border border-neutral-800 bg-[#18181D] p-4">
                    Événements actifs :{' '}
                    <strong className="text-white tabular-nums">
                      {events.filter((e) => e.status === 'Actif').length}
                    </strong>{' '}
                    / {events.length}
                  </div>
                  <div className="rounded-2xl border border-neutral-800 bg-[#18181D] p-4">
                    Utilisateurs inscrits :{' '}
                    <strong className="text-white tabular-nums">{users.length}</strong> (
                    {users.filter((u) => u.status === 'En attente').length} en attente)
                  </div>
                  <div className="rounded-2xl border border-neutral-800 bg-[#18181D] p-4">
                    Demandes de retrait en attente :{' '}
                    <strong className="text-orange-400 tabular-nums">
                      {withdrawals.filter((w) => w.status === 'En attente').length}
                    </strong>
                  </div>
                </div>
              </div>
            )}

            {/* 2. ÉVÉNEMENTS ET TICKETS */}
            {activeTab === 'events_tickets' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-white">
                    Événements & Billetterie ({ticketEvents.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCreateEventForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
                  >
                    <Plus className="h-4 w-4" />
                    Créer un événement (Tickets)
                  </button>
                </div>

                {showCreateEventForm && (
                  <form
                    onSubmit={handleCreateTicketEventSubmit}
                    className="space-y-3 rounded-2xl border border-neutral-700 bg-[#1A1A20] p-4"
                  >
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        required
                        value={newEvtTitle}
                        onChange={(e) => setNewEvtTitle(e.target.value)}
                        placeholder="Titre de l’événement"
                        className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-sm text-white"
                      />
                      <input
                        type="text"
                        value={newEvtCity}
                        onChange={(e) => setNewEvtCity(e.target.value)}
                        placeholder="Ville (ex: Lomé)"
                        className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-sm text-white"
                      />
                      <input
                        type="date"
                        value={newEvtDate}
                        onChange={(e) => setNewEvtDate(e.target.value)}
                        className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-sm text-white"
                      />
                    </div>
                    <input
                      type="text"
                      value={newEvtDesc}
                      onChange={(e) => setNewEvtDesc(e.target.value)}
                      placeholder="Description courte"
                      className="h-10 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-sm text-white"
                    />
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-neutral-300">
                        Prix et quantités des tickets (FCFA)
                      </p>
                      {newEvtTiers.map((tier, idx) => (
                        <div key={tier.id} className="grid grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={tier.name}
                            onChange={(e) =>
                              setNewEvtTiers((prev) =>
                                prev.map((t, i) => (i === idx ? { ...t, name: e.target.value } : t))
                              )
                            }
                            placeholder="Catégorie"
                            className="h-9 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 text-xs text-white"
                          />
                          <input
                            type="number"
                            value={tier.price}
                            onChange={(e) =>
                              setNewEvtTiers((prev) =>
                                prev.map((t, i) =>
                                  i === idx ? { ...t, price: Number(e.target.value) || 0 } : t
                                )
                              )
                            }
                            placeholder="Prix FCFA"
                            className="h-9 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 font-mono text-xs text-white"
                          />
                          <input
                            type="number"
                            value={tier.totalSeats}
                            onChange={(e) =>
                              setNewEvtTiers((prev) =>
                                prev.map((t, i) =>
                                  i === idx ? { ...t, totalSeats: Number(e.target.value) || 1 } : t
                                )
                              )
                            }
                            placeholder="Places"
                            className="h-9 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 font-mono text-xs text-white"
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowCreateEventForm(false)}
                        className="rounded-full border border-neutral-700 px-4 py-1.5 text-xs font-semibold text-neutral-300"
                      >
                        Annuler
                      </button>
                      <button
                        type="submit"
                        className="rounded-full bg-orange-500 px-5 py-1.5 text-xs font-bold text-white"
                      >
                        Publier l’événement
                      </button>
                    </div>
                  </form>
                )}

                {/* Liste des événements */}
                <div className="overflow-x-auto rounded-2xl border border-neutral-800">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-neutral-900 text-neutral-400">
                      <tr className="border-b border-neutral-800">
                        <th className="px-4 py-3">Événement</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Tarifs / Places</th>
                        <th className="px-4 py-3">Statut</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                      {ticketEvents.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-8 text-center text-neutral-400">
                            Aucun événement enregistré pour le moment.
                          </td>
                        </tr>
                      ) : (
                        ticketEvents.map((evt) => (
                          <tr key={evt.id} className="hover:bg-neutral-900/50">
                            <td className="px-4 py-3 font-semibold text-white">
                              {evt.title}
                              <span className="block text-[11px] font-normal text-neutral-400">
                                {evt.city} · {evt.date}
                              </span>
                            </td>
                            <td className="px-4 py-3 capitalize text-orange-400">{evt.type}</td>
                            <td className="px-4 py-3 font-mono text-neutral-300">
                              {evt.type === 'ticket' && evt.ticketTiers
                                ? evt.ticketTiers
                                    .map((t) => `${t.name}: ${t.price} F (${t.soldSeats}/${t.totalSeats})`)
                                    .join(' · ')
                                : evt.type === 'vote'
                                  ? `${evt.votePrice || 100} F / vote`
                                  : formatFCFA(evt.goalAmount || 0)}
                            </td>
                            <td className="px-4 py-3 font-semibold">
                              <span
                                className={
                                  evt.status === 'Actif'
                                    ? 'text-emerald-400'
                                    : evt.status === 'En pause' || evt.status === 'Clôturée'
                                      ? 'text-neutral-400'
                                      : 'text-amber-400'
                                }
                              >
                                {evt.status}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                {evt.status !== 'Actif' ? (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateEventStatus(evt.id, 'Actif')}
                                    className="rounded-full bg-emerald-600 px-2.5 py-1 font-bold text-white hover:bg-emerald-700"
                                  >
                                    Activer
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateEventStatus(evt.id, 'En pause')}
                                    className="rounded-full border border-neutral-700 px-2.5 py-1 text-neutral-200 hover:border-amber-400"
                                  >
                                    Pause
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditingTicketEvent({
                                      ...evt,
                                      ticketTiers: evt.ticketTiers
                                        ? evt.ticketTiers.map((t) => ({ ...t }))
                                        : undefined,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-full border border-neutral-700 px-2.5 py-1 text-neutral-200 hover:border-orange-500"
                                >
                                  <Edit3 className="h-3 w-3" />
                                  Modifier
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteEvent(evt.id)}
                                  className="inline-flex items-center gap-1 rounded-full border border-red-800 bg-red-950/60 px-2.5 py-1 text-red-300 hover:bg-red-900"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Supprimer
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Liste des acheteurs de tickets */}
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display text-sm font-bold text-white">
                      Acheteurs de tickets ({ticketBuyers.length})
                    </h4>
                    <select
                      value={buyersEventFilter}
                      onChange={(e) => setBuyersEventFilter(e.target.value)}
                      className="h-9 rounded-full border border-neutral-700 bg-neutral-900 px-3 text-xs text-white"
                    >
                      <option value="all">Tous les événements</option>
                      {events
                        .filter((e) => e.type === 'ticket')
                        .map((e) => (
                          <option key={e.id} value={e.id}>
                            {e.title}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-neutral-800">
                    <table className="w-full min-w-[600px] text-left text-xs">
                      <thead className="bg-neutral-900 text-neutral-400">
                        <tr className="border-b border-neutral-800">
                          <th className="px-4 py-2.5">Acheteur</th>
                          <th className="px-4 py-2.5">Téléphone</th>
                          <th className="px-4 py-2.5">Événement / Billet</th>
                          <th className="px-4 py-2.5">Code QR</th>
                          <th className="px-4 py-2.5 text-right">Montant</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800">
                        {ticketBuyers.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-6 text-center text-neutral-400">
                              Aucun acheteur de ticket pour le moment.
                            </td>
                          </tr>
                        ) : (
                          ticketBuyers.map((tx) => {
                            const matchedTicket = issuedTickets.find(
                              (it) => it.code === tx.ticketCode
                            );
                            return (
                              <tr key={tx.id}>
                                <td className="px-4 py-2.5 font-semibold text-white">
                                  {tx.payerName}
                                </td>
                                <td className="px-4 py-2.5 font-mono text-neutral-300 tabular-nums">
                                  {tx.phone}
                                </td>
                                <td className="px-4 py-2.5 text-neutral-300">
                                  {tx.eventTitle} · {tx.details}
                                </td>
                                <td className="px-4 py-2.5 font-mono text-orange-400">
                                  {tx.ticketCode || matchedTicket?.code || '—'}
                                </td>
                                <td className="px-4 py-2.5 text-right font-mono font-bold text-white tabular-nums">
                                  {formatFCFA(tx.amount)}
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 3. VOTES */}
            {activeTab === 'votes' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-white">
                    Concours de vote ({voteEvents.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCreateVoteForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
                  >
                    <Plus className="h-4 w-4" />
                    Créer un concours de vote
                  </button>
                </div>

                {showCreateVoteForm && (
                  <form
                    onSubmit={handleCreateVoteSubmit}
                    className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-700 bg-[#1A1A20] p-4 sm:grid-cols-5"
                  >
                    <input
                      type="text"
                      required
                      value={voteTitle}
                      onChange={(e) => setVoteTitle(e.target.value)}
                      placeholder="Nom du concours (ex: Miss Kpalimé)"
                      className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs text-white sm:col-span-2"
                    />
                    <input
                      type="text"
                      value={voteCity}
                      onChange={(e) => setVoteCity(e.target.value)}
                      placeholder="Ville"
                      className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs text-white"
                    />
                    <input
                      type="number"
                      min={50}
                      value={voteUnitPrice}
                      onChange={(e) => setVoteUnitPrice(Number(e.target.value) || 100)}
                      placeholder="Prix vote (FCFA)"
                      className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 font-mono text-xs text-white"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-full bg-orange-500 px-4 text-xs font-bold text-white hover:bg-orange-600"
                    >
                      Créer
                    </button>
                  </form>
                )}

                {voteEvents.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    {voteEvents.map((ve) => (
                      <button
                        key={ve.id}
                        type="button"
                        onClick={() => setSelectedVoteId(ve.id)}
                        className={`rounded-full border px-4 py-1.5 text-xs font-semibold ${
                          activeVoteEvent?.id === ve.id
                            ? 'border-orange-500 bg-orange-500 text-white'
                            : 'border-neutral-700 bg-neutral-900 text-neutral-300'
                        }`}
                      >
                        {ve.title} ({ve.votePrice || 100} F)
                      </button>
                    ))}
                  </div>
                )}

                {!activeVoteEvent ? (
                  <div className="rounded-2xl border border-neutral-800 p-8 text-center text-xs text-neutral-400">
                    Aucun concours de vote créé pour le moment.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Barre de gestion du concours sélectionné */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-800 bg-[#18181D] p-4">
                      <div>
                        <p className="text-sm font-bold text-white">{activeVoteEvent.title}</p>
                        <p className="text-xs text-neutral-400">
                          Prix du vote :{' '}
                          <strong className="text-orange-400 tabular-nums">
                            {formatFCFA(activeVoteEvent.votePrice || 100)}
                          </strong>{' '}
                          · Statut : {activeVoteEvent.status}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {activeVoteEvent.status !== 'Actif' ? (
                          <button
                            type="button"
                            onClick={() => onUpdateEventStatus(activeVoteEvent.id, 'Actif')}
                            className="rounded-full bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white"
                          >
                            Activer
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUpdateEventStatus(activeVoteEvent.id, 'En pause')}
                            className="rounded-full border border-neutral-700 px-3 py-1.5 text-xs font-semibold text-neutral-200"
                          >
                            Mettre en pause
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingVoteEvent({
                              ...activeVoteEvent,
                              candidates: activeVoteEvent.candidates?.map((c) => ({ ...c })),
                            })
                          }
                          className="rounded-full border border-neutral-700 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:border-orange-500"
                        >
                          Modifier prix / infos
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteEvent(activeVoteEvent.id)}
                          className="rounded-full border border-red-800 bg-red-950/60 px-3 py-1.5 text-xs font-semibold text-red-300"
                        >
                          Supprimer concours
                        </button>
                      </div>
                    </div>

                    {/* Ajouter un candidat avec photo */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!candName.trim()) return;
                        onAddCandidate(activeVoteEvent.id, {
                          name: candName.trim(),
                          number:
                            candNum.trim() ||
                            String((activeVoteEvent.candidates?.length || 0) + 1).padStart(2, '0'),
                          photo: candPhoto.trim(),
                        });
                        setCandName('');
                        setCandNum('');
                        setCandPhoto('');
                      }}
                      className="grid grid-cols-1 gap-2.5 rounded-2xl border border-neutral-800 bg-[#18181D] p-4 sm:grid-cols-12"
                    >
                      <input
                        type="text"
                        value={candNum}
                        onChange={(e) => setCandNum(e.target.value)}
                        placeholder="N°"
                        className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 font-mono text-xs text-white sm:col-span-2"
                      />
                      <input
                        type="text"
                        required
                        value={candName}
                        onChange={(e) => setCandName(e.target.value)}
                        placeholder="Nom du candidat"
                        className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs text-white sm:col-span-4"
                      />
                      <input
                        type="url"
                        value={candPhoto.startsWith('data:') ? '' : candPhoto}
                        onChange={(e) => setCandPhoto(e.target.value)}
                        placeholder="URL photo (ou importer)"
                        className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs text-white sm:col-span-3"
                      />
                      <label className="flex h-10 cursor-pointer items-center justify-center gap-1 rounded-xl border border-neutral-700 bg-neutral-900 px-2 text-xs text-neutral-300 hover:border-orange-500 sm:col-span-1">
                        <Upload className="h-3.5 w-3.5" />
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleCandidatePhotoFile}
                          className="sr-only"
                        />
                      </label>
                      <button
                        type="submit"
                        className="h-10 rounded-full bg-orange-500 px-3 text-xs font-bold text-white hover:bg-orange-600 sm:col-span-2"
                      >
                        + Candidat
                      </button>
                    </form>

                    {/* Classement en temps réel */}
                    <div className="rounded-2xl border border-neutral-800 bg-[#18181D] p-4">
                      <div className="flex items-center gap-2">
                        <Trophy className="h-4 w-4 text-orange-400" />
                        <h4 className="font-display text-sm font-bold text-white">
                          Classement en temps réel
                        </h4>
                      </div>

                      {(activeVoteEvent.candidates || []).length === 0 ? (
                        <p className="mt-3 text-xs text-neutral-400">
                          Aucun candidat ajouté pour ce concours.
                        </p>
                      ) : (
                        <div className="mt-3 divide-y divide-neutral-800">
                          {[...(activeVoteEvent.candidates || [])]
                            .sort((a, b) => b.votes - a.votes)
                            .map((cand, index) => (
                              <div
                                key={cand.id}
                                className="flex items-center justify-between gap-3 py-2.5 text-xs"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <span
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono font-bold ${
                                      index === 0
                                        ? 'bg-orange-500 text-white'
                                        : 'bg-neutral-800 text-neutral-300'
                                    }`}
                                  >
                                    {index + 1}
                                  </span>
                                  {cand.photo ? (
                                    <img
                                      src={cand.photo}
                                      alt={cand.name}
                                      className="h-8 w-8 rounded-full object-cover"
                                    />
                                  ) : (
                                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-800 font-mono text-[11px] font-bold text-orange-400">
                                      #{cand.number}
                                    </span>
                                  )}
                                  <span className="truncate font-semibold text-white">
                                    {cand.name}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0">
                                  <span className="font-mono font-bold text-orange-400 tabular-nums">
                                    {formatCompactNumber(cand.votes)} votes
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onDeleteCandidate(activeVoteEvent.id, cand.id)}
                                    aria-label={`Retirer ${cand.name}`}
                                    className="rounded-lg p-1 text-neutral-500 hover:bg-red-950 hover:text-red-400"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 4. CAGNOTTES */}
            {activeTab === 'cagnottes' && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-white">
                    Cagnottes solidaires ({cagnotteEvents.length})
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowCreateCagnotteForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
                  >
                    <Plus className="h-4 w-4" />
                    Créer une cagnotte
                  </button>
                </div>

                {showCreateCagnotteForm && (
                  <form
                    onSubmit={handleCreateCagnotteSubmit}
                    className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-700 bg-[#1A1A20] p-4 sm:grid-cols-4"
                  >
                    <input
                      type="text"
                      required
                      value={cagTitle}
                      onChange={(e) => setCagTitle(e.target.value)}
                      placeholder="Titre de la cagnotte"
                      className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs text-white sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={5000}
                      step={5000}
                      value={cagGoal}
                      onChange={(e) => setCagGoal(Number(e.target.value) || 0)}
                      placeholder="Objectif FCFA"
                      className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 font-mono text-xs text-white"
                    />
                    <input
                      type="text"
                      value={cagCity}
                      onChange={(e) => setCagCity(e.target.value)}
                      placeholder="Ville"
                      className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs text-white"
                    />
                    <input
                      type="text"
                      value={cagDesc}
                      onChange={(e) => setCagDesc(e.target.value)}
                      placeholder="Description"
                      className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-xs text-white sm:col-span-3"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-full bg-orange-500 px-4 text-xs font-bold text-white hover:bg-orange-600"
                    >
                      Publier
                    </button>
                  </form>
                )}

                <div className="overflow-x-auto rounded-2xl border border-neutral-800">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="bg-neutral-900 text-neutral-400">
                      <tr className="border-b border-neutral-800">
                        <th className="px-4 py-3">Cagnotte</th>
                        <th className="px-4 py-3 text-right">Collecté / Objectif</th>
                        <th className="px-4 py-3">Statut</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                      {cagnotteEvents.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-6 text-center text-neutral-400">
                            Aucune cagnotte créée pour le moment.
                          </td>
                        </tr>
                      ) : (
                        cagnotteEvents.map((c) => (
                          <tr key={c.id}>
                            <td className="px-4 py-3 font-semibold text-white">{c.title}</td>
                            <td className="px-4 py-3 text-right font-mono tabular-nums">
                              <span className="font-bold text-orange-400">
                                {formatFCFA(c.collectedAmount || 0)}
                              </span>{' '}
                              / {formatFCFA(c.goalAmount || 0)}
                            </td>
                            <td className="px-4 py-3 font-semibold text-neutral-300">{c.status}</td>
                            <td className="px-4 py-3">
                              <div className="flex flex-wrap justify-end gap-1.5">
                                {c.status !== 'Actif' && c.status !== 'Clôturée' && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateEventStatus(c.id, 'Actif')}
                                    className="rounded-full bg-emerald-600 px-2.5 py-1 font-bold text-white"
                                  >
                                    Activer
                                  </button>
                                )}
                                {c.status !== 'Clôturée' && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateEventStatus(c.id, 'Clôturée')}
                                    className="rounded-full border border-neutral-700 px-2.5 py-1 text-neutral-200 hover:border-red-400"
                                  >
                                    Clôturer
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditingCagnotte({ ...c })}
                                  className="rounded-full border border-neutral-700 px-2.5 py-1 text-neutral-200 hover:border-orange-500"
                                >
                                  Modifier
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Contributions */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="font-display text-sm font-bold text-white">
                      Contributions ({cagnotteContributions.length})
                    </h4>
                    <select
                      value={selectedCagContributionsId}
                      onChange={(e) => setSelectedCagContributionsId(e.target.value)}
                      className="h-8 rounded-full border border-neutral-700 bg-neutral-900 px-3 text-xs text-white"
                    >
                      <option value="all">Toutes les cagnottes</option>
                      {cagnotteEvents.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="max-h-40 overflow-y-auto rounded-2xl border border-neutral-800 divide-y divide-neutral-800 text-xs">
                    {cagnotteContributions.length === 0 ? (
                      <p className="py-5 text-center text-neutral-400">Aucune contribution reçue.</p>
                    ) : (
                      cagnotteContributions.map((don) => (
                        <div key={don.id} className="flex items-center justify-between px-4 py-2.5">
                          <div>
                            <span className="font-semibold text-white">{don.payerName}</span>
                            <span className="ml-2 text-neutral-400">
                              {don.eventTitle} · {don.date}
                            </span>
                          </div>
                          <span className="font-mono font-bold text-orange-400 tabular-nums">
                            {formatFCFA(don.amount)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Demandes de retrait */}
                <div className="space-y-2">
                  <h4 className="font-display text-sm font-bold text-white">
                    Demandes de retrait ({withdrawals.length})
                  </h4>
                  <div className="overflow-x-auto rounded-2xl border border-neutral-800">
                    <table className="w-full min-w-[600px] text-left text-xs">
                      <thead className="bg-neutral-900 text-neutral-400">
                        <tr className="border-b border-neutral-800">
                          <th className="px-4 py-2.5">Promoteur</th>
                          <th className="px-4 py-2.5">Opérateur / Téléphone</th>
                          <th className="px-4 py-2.5 text-right">Montant</th>
                          <th className="px-4 py-2.5">Statut</th>
                          <th className="px-4 py-2.5 text-right">Validation</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-800">
                        {withdrawals.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="py-6 text-center text-neutral-400">
                              Aucune demande de retrait enregistrée.
                            </td>
                          </tr>
                        ) : (
                          withdrawals.map((wd) => (
                            <tr key={wd.id}>
                              <td className="px-4 py-2.5 font-semibold text-white">
                                {wd.promoterName}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-neutral-300 tabular-nums">
                                {wd.operator} · {wd.phone}
                              </td>
                              <td className="px-4 py-2.5 text-right font-mono font-bold text-white tabular-nums">
                                {formatFCFA(wd.amount)}
                              </td>
                              <td className="px-4 py-2.5 font-semibold">
                                <span
                                  className={
                                    wd.status === 'Validé'
                                      ? 'text-emerald-400'
                                      : wd.status === 'Refusé'
                                        ? 'text-red-400'
                                        : 'text-amber-400'
                                  }
                                >
                                  {wd.status}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 text-right">
                                {wd.status === 'En attente' && (
                                  <div className="inline-flex gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onUpdateWithdrawalStatus(wd.id, 'Validé')}
                                      className="rounded-full bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                                    >
                                      Valider
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onUpdateWithdrawalStatus(wd.id, 'Refusé')}
                                      className="rounded-full border border-red-800 bg-red-950/60 px-3 py-1 font-semibold text-red-300 hover:bg-red-900"
                                    >
                                      Refuser
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 5. FINANCES */}
            {activeTab === 'finances' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="font-display text-lg font-bold text-white">
                    Historique des transactions ({filteredFinances.length})
                  </h3>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex rounded-full bg-neutral-900 p-1">
                      {(
                        [
                          { id: 'all', label: 'Tous' },
                          { id: 'Ticket', label: 'Ticket' },
                          { id: 'Vote', label: 'Vote' },
                          { id: 'Don', label: 'Cagnotte' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setFinanceTypeFilter(t.id)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            financeTypeFilter === t.id
                              ? 'bg-orange-500 text-white'
                              : 'text-neutral-300'
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <select
                      value={financeDateFilter}
                      onChange={(e) =>
                        setFinanceDateFilter(
                          e.target.value as 'all' | 'today' | 'week' | 'month' | 'custom'
                        )
                      }
                      className="h-8 rounded-full border border-neutral-700 bg-neutral-900 px-3 text-xs text-white"
                    >
                      <option value="all">Toutes les dates</option>
                      <option value="today">Aujourd’hui</option>
                      <option value="week">7 derniers jours</option>
                      <option value="month">Ce mois</option>
                      <option value="custom">Date précise</option>
                    </select>

                    {financeDateFilter === 'custom' && (
                      <input
                        type="date"
                        value={customDate}
                        onChange={(e) => setCustomDate(e.target.value)}
                        className="h-8 rounded-full border border-neutral-700 bg-neutral-900 px-3 text-xs text-white"
                      />
                    )}
                  </div>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-neutral-800">
                  <table className="w-full min-w-[680px] text-left text-xs">
                    <thead className="bg-neutral-900 text-neutral-400">
                      <tr className="border-b border-neutral-800">
                        <th className="px-4 py-3">Client</th>
                        <th className="px-4 py-3">Événement</th>
                        <th className="px-4 py-3">Type</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3 text-right">Montant</th>
                        <th className="px-4 py-3 text-right">Statut</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                      {filteredFinances.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-neutral-400">
                            Aucune transaction pour ces critères.
                          </td>
                        </tr>
                      ) : (
                        filteredFinances.map((tx) => (
                          <tr key={tx.id}>
                            <td className="px-4 py-3 font-semibold text-white">
                              {tx.payerName}
                              <span className="block font-mono text-[11px] font-normal text-neutral-400 tabular-nums">
                                {tx.phone}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-neutral-300">
                              {tx.eventTitle}
                              <span className="block text-[11px] text-neutral-500">{tx.details}</span>
                            </td>
                            <td className="px-4 py-3 font-semibold text-orange-400">
                              {tx.type === 'Don' ? 'Cagnotte' : tx.type} · {tx.operator}
                            </td>
                            <td className="px-4 py-3 font-mono text-neutral-400 tabular-nums">
                              {tx.date}
                            </td>
                            <td className="px-4 py-3 text-right font-mono font-bold text-white tabular-nums">
                              {formatFCFA(tx.amount)}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold">
                              <span
                                className={
                                  tx.status === 'Payé' ? 'text-emerald-400' : 'text-red-400'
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
              </div>
            )}

            {/* 6. UTILISATEURS */}
            {activeTab === 'users' && (
              <div className="space-y-4">
                <h3 className="font-display text-lg font-bold text-white">
                  Utilisateurs inscrits ({users.length})
                </h3>
                <div className="overflow-x-auto rounded-2xl border border-neutral-800">
                  <table className="w-full min-w-[660px] text-left text-xs">
                    <thead className="bg-neutral-900 text-neutral-400">
                      <tr className="border-b border-neutral-800">
                        <th className="px-4 py-3">Nom</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Téléphone</th>
                        <th className="px-4 py-3">Inscription</th>
                        <th className="px-4 py-3">Statut</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800">
                      {users.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-neutral-400">
                            Aucun utilisateur inscrit pour le moment.
                          </td>
                        </tr>
                      ) : (
                        users.map((u) => (
                          <tr key={u.id}>
                            <td className="px-4 py-3 font-semibold text-white">{u.name}</td>
                            <td className="px-4 py-3 text-neutral-300">{u.email}</td>
                            <td className="px-4 py-3 font-mono text-neutral-300 tabular-nums">
                              {u.phone}
                            </td>
                            <td className="px-4 py-3 font-mono text-neutral-400 tabular-nums">
                              {u.createdAt}
                            </td>
                            <td className="px-4 py-3 font-bold">
                              <span
                                className={
                                  u.status === 'Actif'
                                    ? 'text-emerald-400'
                                    : u.status === 'Bloqué'
                                      ? 'text-red-400'
                                      : 'text-amber-400'
                                }
                              >
                                {u.status}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-1.5">
                                {u.status !== 'Actif' && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateUserStatus(u.id, 'Actif')}
                                    className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 font-bold text-white hover:bg-emerald-700"
                                  >
                                    <Check className="h-3 w-3" />
                                    {u.status === 'Bloqué' ? 'Débloquer' : 'Approuver'}
                                  </button>
                                )}
                                {u.status !== 'Bloqué' && (
                                  <button
                                    type="button"
                                    onClick={() => onUpdateUserStatus(u.id, 'Bloqué')}
                                    className="inline-flex items-center gap-1 rounded-full border border-red-800 bg-red-950/60 px-3 py-1 font-semibold text-red-300 hover:bg-red-900"
                                  >
                                    <Ban className="h-3 w-3" />
                                    Bloquer
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* BARRE FIXE EN BAS (FINE ET DISCRÈTE EN MODE RÉDUIT) */}
      <div className="mx-auto flex h-11 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-[11px] font-bold text-white shrink-0">
            <Lock className="h-3 w-3" />
            Admin
          </span>
          <span className="truncate text-xs text-neutral-400">
            {adminEmail} · {formatFCFA(stats.totalRevenues)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-full bg-neutral-800 px-3.5 py-1 text-xs font-bold text-white transition-colors hover:bg-orange-500 shrink-0"
        >
          {isOpen ? (
            <>
              Réduire
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Ouvrir le panneau
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {/* MODAL MODIFIER ÉVÉNEMENT / TICKETS */}
      {editingTicketEvent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-neutral-800 bg-[#141418] p-6 text-white">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-lg font-bold">Modifier l’événement</h4>
              <button type="button" onClick={() => setEditingTicketEvent(null)}>
                <X className="h-5 w-5 text-neutral-400" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditEvent(editingTicketEvent.id, {
                  title: editingTicketEvent.title,
                  description: editingTicketEvent.description,
                  city: editingTicketEvent.city,
                  date: editingTicketEvent.date,
                  ticketTiers: editingTicketEvent.ticketTiers,
                });
                setEditingTicketEvent(null);
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <input
                type="text"
                required
                value={editingTicketEvent.title}
                onChange={(e) =>
                  setEditingTicketEvent({ ...editingTicketEvent, title: e.target.value })
                }
                placeholder="Titre"
                className="h-10 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={editingTicketEvent.city}
                  onChange={(e) =>
                    setEditingTicketEvent({ ...editingTicketEvent, city: e.target.value })
                  }
                  placeholder="Ville"
                  className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-white"
                />
                <input
                  type="text"
                  value={editingTicketEvent.date}
                  onChange={(e) =>
                    setEditingTicketEvent({ ...editingTicketEvent, date: e.target.value })
                  }
                  placeholder="Date"
                  className="h-10 rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-white"
                />
              </div>
              {editingTicketEvent.ticketTiers && (
                <div className="space-y-2 border-t border-neutral-800 pt-3">
                  <p className="font-semibold text-neutral-300">Prix & quantités des tickets</p>
                  {editingTicketEvent.ticketTiers.map((t, idx) => (
                    <div key={t.id} className="grid grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={t.name}
                        onChange={(e) => {
                          const next = editingTicketEvent.ticketTiers!.map((item, i) =>
                            i === idx ? { ...item, name: e.target.value } : item
                          );
                          setEditingTicketEvent({ ...editingTicketEvent, ticketTiers: next });
                        }}
                        className="h-9 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 text-white"
                      />
                      <input
                        type="number"
                        value={t.price}
                        onChange={(e) => {
                          const next = editingTicketEvent.ticketTiers!.map((item, i) =>
                            i === idx ? { ...item, price: Number(e.target.value) || 0 } : item
                          );
                          setEditingTicketEvent({ ...editingTicketEvent, ticketTiers: next });
                        }}
                        className="h-9 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 font-mono text-white"
                      />
                      <input
                        type="number"
                        value={t.totalSeats}
                        onChange={(e) => {
                          const next = editingTicketEvent.ticketTiers!.map((item, i) =>
                            i === idx
                              ? { ...item, totalSeats: Number(e.target.value) || 1 }
                              : item
                          );
                          setEditingTicketEvent({ ...editingTicketEvent, ticketTiers: next });
                        }}
                        className="h-9 rounded-lg border border-neutral-700 bg-neutral-900 px-2.5 font-mono text-white"
                      />
                    </div>
                  ))}
                </div>
              )}
              <button
                type="submit"
                className="h-10 w-full rounded-full bg-orange-500 font-bold text-white hover:bg-orange-600"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFIER CONCOURS DE VOTE */}
      {editingVoteEvent && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-[#141418] p-6 text-white">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-lg font-bold">Modifier le concours de vote</h4>
              <button type="button" onClick={() => setEditingVoteEvent(null)}>
                <X className="h-5 w-5 text-neutral-400" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditEvent(editingVoteEvent.id, {
                  title: editingVoteEvent.title,
                  description: editingVoteEvent.description,
                  city: editingVoteEvent.city,
                  date: editingVoteEvent.date,
                  votePrice: editingVoteEvent.votePrice,
                });
                setEditingVoteEvent(null);
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <input
                type="text"
                required
                value={editingVoteEvent.title}
                onChange={(e) =>
                  setEditingVoteEvent({ ...editingVoteEvent, title: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-white"
              />
              <input
                type="number"
                min={50}
                value={editingVoteEvent.votePrice || 100}
                onChange={(e) =>
                  setEditingVoteEvent({
                    ...editingVoteEvent,
                    votePrice: Number(e.target.value) || 100,
                  })
                }
                placeholder="Prix du vote (FCFA)"
                className="h-10 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 font-mono text-white"
              />
              <button
                type="submit"
                className="h-10 w-full rounded-full bg-orange-500 font-bold text-white hover:bg-orange-600"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL MODIFIER CAGNOTTE */}
      {editingCagnotte && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-[#141418] p-6 text-white">
            <div className="flex items-center justify-between">
              <h4 className="font-display text-lg font-bold">Modifier la cagnotte</h4>
              <button type="button" onClick={() => setEditingCagnotte(null)}>
                <X className="h-5 w-5 text-neutral-400" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditEvent(editingCagnotte.id, {
                  title: editingCagnotte.title,
                  description: editingCagnotte.description,
                  city: editingCagnotte.city,
                  date: editingCagnotte.date,
                  goalAmount: editingCagnotte.goalAmount,
                });
                setEditingCagnotte(null);
              }}
              className="mt-4 space-y-3 text-xs"
            >
              <input
                type="text"
                required
                value={editingCagnotte.title}
                onChange={(e) =>
                  setEditingCagnotte({ ...editingCagnotte, title: e.target.value })
                }
                className="h-10 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 text-white"
              />
              <input
                type="number"
                min={5000}
                step={5000}
                value={editingCagnotte.goalAmount || 500000}
                onChange={(e) =>
                  setEditingCagnotte({
                    ...editingCagnotte,
                    goalAmount: Number(e.target.value) || 0,
                  })
                }
                className="h-10 w-full rounded-xl border border-neutral-700 bg-neutral-900 px-3 font-mono text-white"
              />
              <button
                type="submit"
                className="h-10 w-full rounded-full bg-orange-500 font-bold text-white hover:bg-orange-600"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
