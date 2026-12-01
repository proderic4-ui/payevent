/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  Ticket,
  Vote,
  Wrench,
} from 'lucide-react';
import {
  AdSlotConfig,
  AdminLogEntry,
  Candidate,
  DailyVoteStat,
  EventStatus,
  IssuedTicket,
  PageId,
  PayEventItem,
  PaymentOperator,
  SiteSettings,
  SupportTicket,
  Transaction,
  User,
  UserStatus,
} from './types/payevent';
import {
  INITIAL_ADS,
  INITIAL_EVENTS,
  INITIAL_SITE_SETTINGS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
  INITIAL_VOTES_BY_DAY,
  addCandidate,
  createEvent,
  getDashboard,
  processPayment,
  requestWithdrawal,
} from './services/payeventService';
import {
  dbAddCandidate,
  dbCreateEvent,
  dbDeleteEvent,
  dbDeleteUser,
  dbEditEvent,
  dbEditTransaction,
  dbEditUser,
  dbRecordTransactionAndSyncEvent,
  dbRefundTransaction,
  dbRegisterUser,
  dbUpdateEventStatus,
  dbUpdateUserPassword,
  dbUpdateUserStatus,
  fetchAllFromSupabase,
} from './services/supabaseSync';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { VotePage } from './pages/VotePage';
import { CagnottePage } from './pages/CagnottePage';
import { TicketPage } from './pages/TicketPage';
import { DashboardPage } from './pages/DashboardPage';
import { AdminPage } from './pages/AdminPage';
import { SupportModal } from './components/SupportModal';

function isAdminPath(): boolean {
  return window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isAdminPath);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);

  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('register');
  const [user, setUser] = useState<User | null>(null);

  const [users, setUsers] = useState<User[]>(INITIAL_USERS);
  const [events, setEvents] = useState<PayEventItem[]>(INITIAL_EVENTS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [issuedTickets, setIssuedTickets] = useState<IssuedTicket[]>(INITIAL_TICKETS);
  const [votesByDay, setVotesByDay] = useState<DailyVoteStat[]>(INITIAL_VOTES_BY_DAY);
  const [withdrawnAmount, setWithdrawnAmount] = useState<number>(0);
  const [supabaseError, setSupabaseError] = useState<string | null>(null);

  const [ads, setAds] = useState<AdSlotConfig[]>(INITIAL_ADS);
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(INITIAL_SITE_SETTINGS);
  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(INITIAL_SUPPORT_TICKETS);
  const [adminLogs, setAdminLogs] = useState<AdminLogEntry[]>([]);
  const [showSupportModal, setShowSupportModal] = useState(false);

  const [selectedVoteEventId, setSelectedVoteEventId] = useState<string>('');
  const [selectedCagnotteId, setSelectedCagnotteId] = useState<string>('');
  const [selectedTicketEventId, setSelectedTicketEventId] = useState<string>('');

  // Chargement des vraies données depuis Supabase
  const syncFromSupabase = useCallback(async () => {
    try {
      const snapshot = await fetchAllFromSupabase();
      if (snapshot.supabaseError) {
        setSupabaseError(snapshot.supabaseError);
      } else {
        setSupabaseError(null);
        setUsers(snapshot.users);
        setEvents(snapshot.events);
        setTransactions(snapshot.transactions);
        setIssuedTickets(snapshot.issuedTickets);
        setVotesByDay(snapshot.votesByDay);
      }
    } catch (err) {
      setSupabaseError(err instanceof Error ? err.message : 'Erreur de connexion Supabase');
    }
  }, []);

  useEffect(() => {
    void syncFromSupabase();
  }, [syncFromSupabase]);

  // Écouter les changements d'URL (/admin <-> /)
  useEffect(() => {
    const onPopState = () => {
      setIsAdminRoute(isAdminPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const recordAdminLog = (action: string) => {
    const entry: AdminLogEntry = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      action,
      timestamp: new Date()
        .toLocaleString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
        .replace(',', ' ·'),
    };
    setAdminLogs((prev) => [entry, ...prev]);
  };

  // Seuls les événements avec le statut 'Actif' sont visibles sur le site public
  const publicEvents = useMemo(
    () => events.filter((e) => e.status === 'Actif'),
    [events]
  );

  // Dashboard Promoteur : vraies données Supabase du promoteur connecté (0 si déconnecté)
  const dashboardData = useMemo(() => {
    if (!user) {
      return getDashboard([], [], INITIAL_VOTES_BY_DAY, 0);
    }
    const promoterEvents = events.filter((e) => e.promoterId === user.id);
    const promoterEventIds = new Set(promoterEvents.map((e) => e.id));
    const promoterTransactions = transactions.filter(
      (t) => t.status === 'Payé' && promoterEventIds.has(t.eventId)
    );

    const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    const now = new Date();
    const promoterVotesByDay: DailyVoteStat[] = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(now.getDate() - (6 - i));
      const label = i === 6 ? 'Auj.' : dayNames[d.getDay()];
      const count = promoterTransactions
        .filter((t) => {
          if (t.type !== 'Vote') return false;
          const td = new Date(t.createdAtIso);
          return (
            td.getDate() === d.getDate() &&
            td.getMonth() === d.getMonth() &&
            td.getFullYear() === d.getFullYear()
          );
        })
        .reduce((sum, t) => sum + (t.voteCount || 0), 0);
      return { day: label, votes: count };
    });

    return getDashboard(
      promoterEvents,
      promoterTransactions,
      promoterTransactions.length === 0 ? INITIAL_VOTES_BY_DAY : promoterVotesByDay,
      withdrawnAmount
    );
  }, [user, events, transactions, withdrawnAmount]);

  const navigateTo = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitAdmin = () => {
    window.history.pushState({}, '', '/');
    setIsAdminRoute(false);
    setCurrentPage('home');
  };

  const handleOpenEvent = (evt: PayEventItem) => {
    if (evt.type === 'vote') {
      setSelectedVoteEventId(evt.id);
      navigateTo('vote');
    } else if (evt.type === 'cagnotte') {
      setSelectedCagnotteId(evt.id);
      navigateTo('cagnotte');
    } else {
      setSelectedTicketEventId(evt.id);
      navigateTo('ticket');
    }
  };

  // 2. Enregistrement utilisateur dans la table "users" de Supabase avec statut "en_attente"
  const handleRegisterUser = (newUser: User) => {
    setUsers((prev) => [newUser, ...prev]);
    void dbRegisterUser(newUser).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
  };

  // 3. Création d'événement dans la table "events" de Supabase avec statut "en_attente"
  const handleCreateEvent = (payload: {
    title: string;
    type: 'vote' | 'cagnotte' | 'ticket';
    city: string;
    date: string;
    description: string;
    votePrice?: number;
    candidates?: Array<{ name: string; number: string; photo?: string }>;
    goalAmount?: number;
    ticketTiers?: Array<{ name: string; price: number; totalSeats: number; description?: string }>;
  }) => {
    const { newEvent, updatedEvents } = createEvent(events, {
      ...payload,
      promoterId: user?.id || 'promo-1',
      promoterName: user?.name || 'Promoteur PayEvent',
    });
    setEvents(updatedEvents);
    void dbCreateEvent(newEvent).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    return newEvent;
  };

  const handleAddCandidate = (
    eventId: string,
    candidate: { name: string; number: string }
  ) => {
    const updated = addCandidate(events, eventId, candidate);
    setEvents(updated);
    const targetEvt = updated.find((e) => e.id === eventId);
    const added = targetEvt?.candidates?.[targetEvt.candidates.length - 1];
    if (added) {
      void dbAddCandidate(added).then(({ error }) => {
        if (error) setSupabaseError(error);
      });
    }
  };

  // 4. Vote / Don / Ticket -> enregistre dans "transactions" et incrémente "nombre_votes" dans "candidates"
  const handleProcessVote = (payload: {
    eventId: string;
    candidateId: string;
    voteCount: number;
    payerName: string;
    phone: string;
    operator: PaymentOperator;
  }) => {
    const { result, updatedTransactions, updatedVotesByDay } = processPayment(
      events,
      transactions,
      votesByDay,
      {
        eventId: payload.eventId,
        userId: user?.id,
        payerName: payload.payerName,
        phone: payload.phone,
        operator: payload.operator,
        type: 'Vote',
        candidateId: payload.candidateId,
        voteCount: payload.voteCount,
      }
    );
    setEvents(result.updatedEvents);
    setTransactions(updatedTransactions);
    setVotesByDay(updatedVotesByDay);

    const updatedEvent = result.updatedEvents.find((e) => e.id === payload.eventId);
    void dbRecordTransactionAndSyncEvent(result.transaction, updatedEvent).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
  };

  const handleProcessDonation = (payload: {
    eventId: string;
    amount: number;
    payerName: string;
    phone: string;
    operator: PaymentOperator;
  }) => {
    const { result, updatedTransactions, updatedVotesByDay } = processPayment(
      events,
      transactions,
      votesByDay,
      {
        eventId: payload.eventId,
        userId: user?.id,
        payerName: payload.payerName,
        phone: payload.phone,
        operator: payload.operator,
        type: 'Don',
        donationAmount: payload.amount,
      }
    );
    setEvents(result.updatedEvents);
    setTransactions(updatedTransactions);
    setVotesByDay(updatedVotesByDay);

    const updatedEvent = result.updatedEvents.find((e) => e.id === payload.eventId);
    void dbRecordTransactionAndSyncEvent(result.transaction, updatedEvent).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
  };

  const handlePurchaseTicket = (payload: {
    eventId: string;
    tierId: string;
    quantity: number;
    payerName: string;
    phone: string;
    operator: PaymentOperator;
  }): IssuedTicket | undefined => {
    const { result, updatedTransactions, updatedVotesByDay } = processPayment(
      events,
      transactions,
      votesByDay,
      {
        eventId: payload.eventId,
        userId: user?.id,
        payerName: payload.payerName,
        phone: payload.phone,
        operator: payload.operator,
        type: 'Ticket',
        tierId: payload.tierId,
        ticketQuantity: payload.quantity,
      }
    );
    setEvents(result.updatedEvents);
    setTransactions(updatedTransactions);
    setVotesByDay(updatedVotesByDay);
    if (result.issuedTicket) {
      setIssuedTickets((prev) => [result.issuedTicket!, ...prev]);
    }

    const updatedEvent = result.updatedEvents.find((e) => e.id === payload.eventId);
    void dbRecordTransactionAndSyncEvent(result.transaction, updatedEvent).then(({ error }) => {
      if (error) setSupabaseError(error);
    });

    return result.issuedTicket;
  };

  const handleWithdraw = (
    amount: number,
    phone: string,
    operator: PaymentOperator
  ): string => {
    const res = requestWithdrawal(amount, phone, operator);
    if (res.success) {
      setWithdrawnAmount((prev) => prev + amount);
    }
    return res.reference;
  };

  // === HANDLERS ADMIN SYNCHRONISÉS AVEC SUPABASE ===
  const handleUpdateUserStatus = (userId: string, status: UserStatus) => {
    const target = users.find((u) => u.id === userId);
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, status } : u)));
    if (user?.id === userId) {
      setUser((prev) => (prev ? { ...prev, status } : null));
    }
    void dbUpdateUserStatus(userId, status).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    if (target) {
      const verb =
        status === 'Actif' ? 'approuvé/débloqué' : status === 'Bloqué' ? 'bloqué' : 'mis en attente';
      recordAdminLog(`Admin a ${verb} l’utilisateur ${target.name}`);
    }
  };

  const handleUpdateUserPassword = (userId: string, newPassword: string) => {
    const target = users.find((u) => u.id === userId);
    setUsers((prev) =>
      prev.map((u) => (u.id === userId ? { ...u, password: newPassword } : u))
    );
    if (user?.id === userId) {
      setUser((prev) => (prev ? { ...prev, password: newPassword } : null));
    }
    void dbUpdateUserPassword(userId, newPassword).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    if (target) {
      recordAdminLog(`Admin a modifié le mot de passe de ${target.name}`);
    }
  };

  const handleEditUser = (
    userId: string,
    updates: { name: string; phone: string; email: string }
  ) => {
    setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, ...updates } : u)));
    if (user?.id === userId) {
      setUser((prev) => (prev ? { ...prev, ...updates } : null));
    }
    void dbEditUser(userId, updates).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    recordAdminLog(`Admin a modifié les informations de ${updates.name}`);
  };

  const handleDeleteUser = (userId: string) => {
    const target = users.find((u) => u.id === userId);
    setUsers((prev) => prev.filter((u) => u.id !== userId));
    if (user?.id === userId) {
      setUser(null);
    }
    void dbDeleteUser(userId).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    if (target) {
      recordAdminLog(`Admin a supprimé l’utilisateur ${target.name}`);
    }
  };

  const handleUpdateEventStatus = (eventId: string, status: EventStatus) => {
    const target = events.find((e) => e.id === eventId);
    setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, status } : e)));
    void dbUpdateEventStatus(eventId, status).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    if (target) {
      const verb =
        status === 'Actif'
          ? 'activé'
          : status === 'En pause'
            ? 'mis en pause'
            : status === 'Refusé'
              ? 'refusé/bloqué'
              : 'remis en attente';
      recordAdminLog(`Admin a ${verb} l’événement ${target.title}`);
    }
  };

  const handleEditEvent = (
    eventId: string,
    updates: {
      title: string;
      description: string;
      city: string;
      date: string;
      votePrice?: number;
      candidates?: Candidate[];
    }
  ) => {
    setEvents((prev) => prev.map((e) => (e.id === eventId ? { ...e, ...updates } : e)));
    void dbEditEvent(eventId, updates).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    recordAdminLog(`Admin a modifié l’événement ${updates.title}`);
  };

  const handleDeleteEvent = (eventId: string) => {
    const target = events.find((e) => e.id === eventId);
    setEvents((prev) => prev.filter((e) => e.id !== eventId));
    void dbDeleteEvent(eventId).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    if (target) {
      recordAdminLog(`Admin a supprimé l’événement ${target.title}`);
    }
  };

  const handleRefundTransaction = (txId: string) => {
    const tx = transactions.find((t) => t.id === txId);
    if (!tx || tx.status === 'Remboursé') return;

    setTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, status: 'Remboursé' } : t))
    );

    const nextEvents = events.map((evt) => {
      if (evt.id !== tx.eventId) return evt;
      if (tx.type === 'Vote' && tx.candidateId && tx.voteCount && evt.candidates) {
        return {
          ...evt,
          candidates: evt.candidates.map((c) =>
            c.id === tx.candidateId
              ? { ...c, votes: Math.max(0, c.votes - tx.voteCount!) }
              : c
          ),
        };
      }
      if (tx.type === 'Don') {
        return {
          ...evt,
          collectedAmount: Math.max(0, (evt.collectedAmount || 0) - tx.amount),
          donorsCount: Math.max(0, (evt.donorsCount || 0) - 1),
        };
      }
      return evt;
    });
    setEvents(nextEvents);

    const updatedEvent = nextEvents.find((e) => e.id === tx.eventId);
    void dbRefundTransaction(tx, updatedEvent).then(({ error }) => {
      if (error) setSupabaseError(error);
    });

    if (tx.ticketCode) {
      setIssuedTickets((prev) =>
        prev.map((tk) => (tk.code === tx.ticketCode ? { ...tk, status: 'Annulé' } : tk))
      );
    }

    recordAdminLog(`Admin a remboursé la transaction ${tx.id} (${tx.payerName})`);
  };

  const handleEditTransaction = (
    txId: string,
    updates: { payerName: string; phone: string; amount: number }
  ) => {
    setTransactions((prev) =>
      prev.map((t) => (t.id === txId ? { ...t, ...updates } : t))
    );
    void dbEditTransaction(txId, updates).then(({ error }) => {
      if (error) setSupabaseError(error);
    });
    recordAdminLog(`Admin a corrigé la transaction ${txId}`);
  };

  const handleCancelTicket = (code: string) => {
    setIssuedTickets((prev) =>
      prev.map((t) => (t.code === code ? { ...t, status: 'Annulé' } : t))
    );
    recordAdminLog(`Admin a annulé le billet ${code}`);
  };

  const handleEditTicket = (
    code: string,
    updates: { buyerName: string; buyerPhone: string }
  ) => {
    setIssuedTickets((prev) =>
      prev.map((t) => (t.code === code ? { ...t, ...updates } : t))
    );
    recordAdminLog(`Admin a modifié le billet ${code}`);
  };

  const handleSaveAd = (ad: AdSlotConfig) => {
    setAds((prev) => {
      const exists = prev.some((a) => a.id === ad.id);
      return exists ? prev.map((a) => (a.id === ad.id ? ad : a)) : [...prev, ad];
    });
    recordAdminLog(`Admin a enregistré la publicité (${ad.position}) : ${ad.title}`);
  };

  const handleDeleteAd = (adId: string) => {
    const target = ads.find((a) => a.id === adId);
    setAds((prev) => prev.filter((a) => a.id !== adId));
    if (target) {
      recordAdminLog(`Admin a supprimé la publicité (${target.position})`);
    }
  };

  const handleUpdateSiteSettings = (settings: SiteSettings) => {
    setSiteSettings(settings);
    recordAdminLog(
      `Admin a mis à jour les paramètres (Commission ${settings.commissionRate}%, Maintenance ${settings.maintenanceMode ? 'ON' : 'OFF'})`
    );
  };

  const handleSubmitSupportReport = (payload: {
    name: string;
    contact: string;
    subject: string;
    message: string;
  }) => {
    const item: SupportTicket = {
      id: `SUP-${Date.now()}`,
      ...payload,
      status: 'Ouvert',
      createdAt: new Date().toLocaleString('fr-FR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setSupportTickets((prev) => [item, ...prev]);
  };

  // ROUTE SECRÈTE /admin (lit les vraies données Supabase)
  if (isAdminRoute) {
    return (
      <AdminPage
        isAdminAuthenticated={isAdminAuthenticated}
        onAdminLoginSuccess={() => {
          setIsAdminAuthenticated(true);
          void syncFromSupabase();
          recordAdminLog('Admin connecté au panneau de contrôle');
        }}
        onAdminLogout={() => {
          setIsAdminAuthenticated(false);
        }}
        onExitAdmin={handleExitAdmin}
        users={users}
        events={events}
        transactions={transactions}
        issuedTickets={issuedTickets}
        ads={ads}
        siteSettings={siteSettings}
        supportTickets={supportTickets}
        adminLogs={adminLogs}
        supabaseStatusError={supabaseError}
        onRefreshFromSupabase={() => void syncFromSupabase()}
        onUpdateUserStatus={handleUpdateUserStatus}
        onUpdateUserPassword={handleUpdateUserPassword}
        onEditUser={handleEditUser}
        onDeleteUser={handleDeleteUser}
        onUpdateEventStatus={handleUpdateEventStatus}
        onEditEvent={handleEditEvent}
        onDeleteEvent={handleDeleteEvent}
        onRefundTransaction={handleRefundTransaction}
        onEditTransaction={handleEditTransaction}
        onCancelTicket={handleCancelTicket}
        onEditTicket={handleEditTicket}
        onSaveAd={handleSaveAd}
        onDeleteAd={handleDeleteAd}
        onUpdateSiteSettings={handleUpdateSiteSettings}
        onResolveSupportTicket={(id) => {
          setSupportTickets((prev) =>
            prev.map((s) => (s.id === id ? { ...s, status: 'Résolu' } : s))
          );
          recordAdminLog(`Admin a résolu le ticket support ${id}`);
        }}
        onDeleteSupportTicket={(id) => {
          setSupportTickets((prev) => prev.filter((s) => s.id !== id));
          recordAdminLog(`Admin a supprimé le ticket support ${id}`);
        }}
      />
    );
  }

  // MODE MAINTENANCE SUR LE SITE PUBLIC
  if (siteSettings.maintenanceMode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D0D10] px-6 text-center text-white">
        <span className="font-display text-3xl font-extrabold tracking-tight">
          Pay<span className="text-orange-500">Event</span>
        </span>
        <div className="mt-8 flex h-16 w-16 items-center justify-center rounded-full bg-orange-500/20 text-orange-400">
          <Wrench className="h-8 w-8" />
        </div>
        <h1 className="mt-5 font-display text-3xl font-bold sm:text-4xl">
          Site en maintenance
        </h1>
        <p className="mt-3 max-w-md text-sm text-neutral-300">
          PayEvent effectue une mise à jour technique pour améliorer votre expérience. Nous
          revenons dans quelques instants.
        </p>
      </div>
    );
  }

  const navItems: Array<{ id: PageId; label: string }> = [
    { id: 'home', label: 'Accueil' },
    { id: 'vote', label: 'Voter' },
    { id: 'cagnotte', label: 'Cagnottes' },
    { id: 'ticket', label: 'Tickets' },
    { id: 'dashboard', label: 'Dashboard' },
  ];

  return (
    <div className="min-h-screen bg-white text-neutral-900 pb-20 md:pb-0">
      {/* Header Noir & Orange style FastPays */}
      <header className="sticky top-0 z-40 border-b border-neutral-800 bg-[#0D0D10] text-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500 sm:text-2xl"
          >
            Pay<span className="text-orange-500">Event</span>
          </button>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Navigation principale">
            {navItems.map((item) => {
              const active = currentPage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateTo(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active ? 'text-orange-400' : 'text-neutral-300 hover:text-white'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute right-0 -bottom-1 left-0 h-0.5 rounded-full bg-orange-500" />
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0 sm:gap-3">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => navigateTo('create')}
                  className="hidden rounded-full bg-orange-500 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-600 sm:inline-flex whitespace-nowrap shrink-0"
                >
                  Créer un événement
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setUser(null);
                    navigateTo('home');
                  }}
                  aria-label="Se déconnecter"
                  className="inline-flex items-center gap-1.5 rounded-full border border-neutral-700 bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-neutral-200 hover:border-orange-500 whitespace-nowrap shrink-0"
                >
                  <span className="max-w-[110px] truncate">{user.name}</span>
                  <LogOut className="h-3.5 w-3.5 text-neutral-400" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMode('login');
                    navigateTo('auth');
                  }}
                  className="rounded-full px-3 py-1.5 text-xs font-semibold text-neutral-200 transition-colors hover:text-white whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
                >
                  Se connecter
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthInitialMode('register');
                    navigateTo('auth');
                  }}
                  className="rounded-full bg-orange-500 px-3.5 py-2 text-xs font-bold text-white transition-colors hover:bg-orange-600 whitespace-nowrap shrink-0 sm:px-4 sm:text-sm"
                >
                  Créer un compte gratuit
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Contenu principal */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8">
        {currentPage === 'home' && (
          <HomePage
            events={publicEvents}
            ads={ads}
            onNavigate={navigateTo}
            onOpenEvent={handleOpenEvent}
          />
        )}

        {currentPage === 'auth' && (
          <AuthPage
            initialMode={authInitialMode}
            users={users}
            onRegisterUser={handleRegisterUser}
            onAuthSuccess={(loggedUser) => {
              setUser(loggedUser);
              navigateTo('dashboard');
            }}
            onCancel={() => navigateTo('home')}
          />
        )}

        {currentPage === 'create' && (
          <CreateEventPage
            user={user}
            onCreateEvent={handleCreateEvent}
            onGoHome={() => navigateTo('home')}
            onRequireAuth={() => {
              setAuthInitialMode('register');
              navigateTo('auth');
            }}
          />
        )}

        {currentPage === 'vote' && (
          <VotePage
            events={publicEvents}
            selectedEventId={selectedVoteEventId}
            onSelectEvent={setSelectedVoteEventId}
            onProcessVote={handleProcessVote}
            onAddCandidate={handleAddCandidate}
            onCreateEventClick={() => navigateTo('create')}
          />
        )}

        {currentPage === 'cagnotte' && (
          <CagnottePage
            events={publicEvents}
            selectedEventId={selectedCagnotteId}
            onSelectEvent={setSelectedCagnotteId}
            onProcessDonation={handleProcessDonation}
            onCreateEventClick={() => navigateTo('create')}
          />
        )}

        {currentPage === 'ticket' && (
          <TicketPage
            events={publicEvents}
            selectedEventId={selectedTicketEventId}
            onSelectEvent={setSelectedTicketEventId}
            onPurchaseTicket={handlePurchaseTicket}
            onCreateEventClick={() => navigateTo('create')}
          />
        )}

        {currentPage === 'dashboard' && (
          <DashboardPage
            user={user}
            dashboard={dashboardData}
            onCreateEventClick={() => navigateTo('create')}
            onWithdraw={handleWithdraw}
          />
        )}
      </main>

      {/* Pied de page sobre */}
      <footer className="mt-10 border-t border-neutral-200 bg-neutral-50 py-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <span className="font-display text-lg font-extrabold text-neutral-950">
              Pay<span className="text-orange-500">Event</span>
            </span>
            <p className="mt-1 text-xs text-neutral-500">
              © 2026 PayEvent Afrique · Votes, Cagnottes & Billetterie Mobile Money (Flooz, TMoney, Moov Money).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-neutral-600">
            <button type="button" onClick={() => navigateTo('vote')} className="hover:text-orange-600">
              Voter
            </button>
            <button type="button" onClick={() => navigateTo('cagnotte')} className="hover:text-orange-600">
              Cagnottes
            </button>
            <button type="button" onClick={() => navigateTo('ticket')} className="hover:text-orange-600">
              Tickets
            </button>
            <button type="button" onClick={() => navigateTo('create')} className="hover:text-orange-600">
              Créer un événement
            </button>
            <button type="button" onClick={() => navigateTo('dashboard')} className="hover:text-orange-600">
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => setShowSupportModal(true)}
              className="text-orange-600 hover:underline"
            >
              Signaler un problème
            </button>
          </div>
        </div>
      </footer>

      {showSupportModal && (
        <SupportModal
          onClose={() => setShowSupportModal(false)}
          onSubmitReport={handleSubmitSupportReport}
        />
      )}

      {/* Barre de navigation mobile en bas */}
      <nav
        aria-label="Navigation mobile"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-14 grid-cols-5 border-t border-neutral-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        {(
          [
            { id: 'home', label: 'Accueil', Icon: Home },
            { id: 'vote', label: 'Voter', Icon: Vote },
            { id: 'cagnotte', label: 'Cagnotte', Icon: HeartHandshake },
            { id: 'ticket', label: 'Tickets', Icon: Ticket },
            { id: 'dashboard', label: 'Promoteur', Icon: LayoutDashboard },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = currentPage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigateTo(id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${
                active ? 'text-orange-600' : 'text-neutral-500'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
