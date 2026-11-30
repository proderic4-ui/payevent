/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useMemo, useState } from 'react';
import {
  HeartHandshake,
  Home,
  LayoutDashboard,
  LogOut,
  Ticket,
  Vote,
} from 'lucide-react';
import {
  DailyVoteStat,
  IssuedTicket,
  PageId,
  PayEventItem,
  PaymentOperator,
  Transaction,
  User,
} from './types/payevent';
import {
  INITIAL_EVENTS,
  INITIAL_TRANSACTIONS,
  INITIAL_VOTES_BY_DAY,
  addCandidate,
  createEvent,
  getDashboard,
  processPayment,
  requestWithdrawal,
} from './services/payeventService';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { CreateEventPage } from './pages/CreateEventPage';
import { VotePage } from './pages/VotePage';
import { CagnottePage } from './pages/CagnottePage';
import { TicketPage } from './pages/TicketPage';
import { DashboardPage } from './pages/DashboardPage';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('home');
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'register'>('register');
  const [user, setUser] = useState<User | null>(null);

  const [events, setEvents] = useState<PayEventItem[]>(INITIAL_EVENTS);
  const [transactions, setTransactions] = useState<Transaction[]>(INITIAL_TRANSACTIONS);
  const [votesByDay, setVotesByDay] = useState<DailyVoteStat[]>(INITIAL_VOTES_BY_DAY);
  const [withdrawnAmount, setWithdrawnAmount] = useState<number>(0);

  const [selectedVoteEventId, setSelectedVoteEventId] = useState<string>('');
  const [selectedCagnotteId, setSelectedCagnotteId] = useState<string>('');
  const [selectedTicketEventId, setSelectedTicketEventId] = useState<string>('');

  // Calcul en temps réel du Dashboard via getDashboard()
  const dashboardData = useMemo(
    () => getDashboard(events, transactions, votesByDay, withdrawnAmount),
    [events, transactions, votesByDay, withdrawnAmount]
  );

  const navigateTo = (page: PageId) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    return newEvent;
  };

  const handleAddCandidate = (
    eventId: string,
    candidate: { name: string; number: string }
  ) => {
    setEvents((prev) => addCandidate(prev, eventId, candidate));
  };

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
          {/* Zone 1 : Wordmark unique */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="font-display text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orange-500 sm:text-2xl"
          >
            Pay<span className="text-orange-500">Event</span>
          </button>

          {/* Zone 2 : Liens de navigation concis */}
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

          {/* Zone 3 : Connexion / Création de compte gratuit */}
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
            events={events}
            onNavigate={navigateTo}
            onOpenEvent={handleOpenEvent}
          />
        )}

        {currentPage === 'auth' && (
          <AuthPage
            initialMode={authInitialMode}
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
            onSuccessNavigate={handleOpenEvent}
            onRequireAuth={() => {
              setAuthInitialMode('register');
              navigateTo('auth');
            }}
          />
        )}

        {currentPage === 'vote' && (
          <VotePage
            events={events}
            selectedEventId={selectedVoteEventId}
            onSelectEvent={setSelectedVoteEventId}
            onProcessVote={handleProcessVote}
            onAddCandidate={handleAddCandidate}
            onCreateEventClick={() => navigateTo('create')}
          />
        )}

        {currentPage === 'cagnotte' && (
          <CagnottePage
            events={events}
            selectedEventId={selectedCagnotteId}
            onSelectEvent={setSelectedCagnotteId}
            onProcessDonation={handleProcessDonation}
            onCreateEventClick={() => navigateTo('create')}
          />
        )}

        {currentPage === 'ticket' && (
          <TicketPage
            events={events}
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
          </div>
        </div>
      </footer>

      {/* Barre de navigation mobile en bas (pouce ergonomique) */}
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
