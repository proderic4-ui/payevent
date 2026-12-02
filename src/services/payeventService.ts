import {
  Candidate,
  DailyVoteStat,
  DashboardData,
  IssuedTicket,
  PayEventItem,
  PaymentOperator,
  TicketTier,
  Transaction,
  User,
} from '../types/payevent';
import {
  GENERATED_IMAGES,
  INITIAL_ADS,
  INITIAL_EVENTS,
  INITIAL_SITE_SETTINGS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
  INITIAL_VOTES_BY_DAY,
} from '../data/mockData';

export interface CreateEventInput {
  promoterId: string;
  promoterName: string;
  title: string;
  type: 'vote' | 'cagnotte' | 'ticket';
  city: string;
  date: string;
  description: string;
  coverImage?: string;
  votePrice?: number;
  candidates?: Array<{ name: string; number: string; photo?: string; city?: string }>;
  goalAmount?: number;
  ticketTiers?: Array<{ name: string; price: number; totalSeats: number; description?: string }>;
}

export interface ProcessPaymentInput {
  eventId: string;
  userId?: string;
  payerName: string;
  phone: string;
  operator: PaymentOperator;
  type: 'Vote' | 'Don' | 'Ticket';
  candidateId?: string;
  voteCount?: number;
  donationAmount?: number;
  tierId?: string;
  ticketQuantity?: number;
}

export interface ProcessPaymentResult {
  success: boolean;
  transaction: Transaction;
  updatedEvents: PayEventItem[];
  issuedTicket?: IssuedTicket;
}

export function formatFCFA(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(amount))} FCFA`;
}

export function formatCompactNumber(value: number): string {
  return new Intl.NumberFormat('fr-FR').format(Math.round(value));
}

/**
 * Inscription utilisateur / promoteur (statut "En attente" par défaut jusqu'à validation Admin)
 */
export function registerUser(
  name: string,
  phone: string,
  email: string,
  password: string
): User {
  // TODO: Connecter à Supabase ici (supabase.auth.signUp + table profiles avec status = 'En attente')
  return {
    id: `user-${Date.now()}`,
    name: name.trim(),
    phone: phone.trim(),
    email: email.trim().toLowerCase(),
    password,
    role: 'promoteur',
    status: 'En attente',
    createdAt: new Date().toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }),
  };
}

/**
 * Connexion utilisateur via téléphone ou email
 */
export function loginUser(
  users: User[],
  identifier: string,
  password: string
): { user?: User; error?: string } {
  // TODO: Connecter à Supabase ici (supabase.auth.signInWithPassword)
  const cleanId = identifier.trim().toLowerCase().replace(/\s+/g, '');
  const found = users.find(
    (u) =>
      u.email.toLowerCase() === cleanId ||
      u.phone.replace(/\s+/g, '').toLowerCase() === cleanId
  );

  if (!found) {
    return { error: 'Aucun compte trouvé avec ces identifiants. Créez un compte gratuit.' };
  }
  if (found.password !== password) {
    return { error: 'Mot de passe incorrect.' };
  }
  if (found.status === 'Bloqué') {
    return { error: 'Ce compte a été bloqué par l’administrateur PayEvent.' };
  }
  return { user: found };
}

/**
 * createEvent() — Crée un événement avec statut "En attente de validation"
 */
export function createEvent(
  currentEvents: PayEventItem[],
  input: CreateEventInput
): { newEvent: PayEventItem; updatedEvents: PayEventItem[] } {
  // TODO: Connecter à Supabase ici (supabase.from('events').insert(...))
  const eventId = `evt-${Date.now()}`;

  const defaultCover =
    input.type === 'vote'
      ? GENERATED_IMAGES.missKpalime
      : input.type === 'cagnotte'
        ? GENERATED_IMAGES.cagnotteEcole
        : GENERATED_IMAGES.lomeFestival;

  const palette = ['#EA580C', '#0F172A', '#15803D', '#B45309', '#C2410C', '#047857'];

  const candidates: Candidate[] | undefined =
    input.type === 'vote'
      ? (input.candidates || []).map((c, idx) => ({
          id: `cand-${Date.now()}-${idx}`,
          eventId,
          number: c.number || String(idx + 1).padStart(2, '0'),
          name: c.name,
          photo: c.photo || '',
          accentColor: palette[idx % palette.length],
          city: c.city || input.city,
          votes: 0,
        }))
      : undefined;

  const ticketTiers: TicketTier[] | undefined =
    input.type === 'ticket'
      ? (input.ticketTiers || []).map((t, idx) => ({
          id: `tier-${Date.now()}-${idx}`,
          name: t.name,
          price: t.price,
          totalSeats: t.totalSeats,
          soldSeats: 0,
          description: t.description,
        }))
      : undefined;

  const newEvent: PayEventItem = {
    id: eventId,
    promoterId: input.promoterId,
    promoterName: input.promoterName,
    title: input.title,
    type: input.type,
    city: input.city,
    date: input.date,
    description: input.description,
    coverImage: input.coverImage || defaultCover,
    status: 'En attente de validation',
    commissionPercent: 10,
    createdAt: new Date().toLocaleDateString('fr-FR'),
    votePrice: input.type === 'vote' ? input.votePrice || 100 : undefined,
    candidates,
    goalAmount: input.type === 'cagnotte' ? input.goalAmount || 500000 : undefined,
    collectedAmount: input.type === 'cagnotte' ? 0 : undefined,
    donorsCount: input.type === 'cagnotte' ? 0 : undefined,
    ticketTiers,
    featured: true,
  };

  return {
    newEvent,
    updatedEvents: [newEvent, ...currentEvents],
  };
}

/**
 * addCandidate() — Ajoute un candidat à un événement de vote existant
 */
export function addCandidate(
  currentEvents: PayEventItem[],
  eventId: string,
  candidateInput: { name: string; number: string; photo?: string; city?: string }
): PayEventItem[] {
  // TODO: Connecter à Supabase ici (supabase.from('candidates').insert(...))
  const palette = ['#EA580C', '#0F172A', '#15803D', '#B45309', '#C2410C'];

  return currentEvents.map((evt) => {
    if (evt.id !== eventId || evt.type !== 'vote') return evt;
    const existing = evt.candidates || [];
    const newCandidate: Candidate = {
      id: `cand-${Date.now()}`,
      eventId,
      number: candidateInput.number || String(existing.length + 1).padStart(2, '0'),
      name: candidateInput.name,
      photo: candidateInput.photo || '',
      accentColor: palette[existing.length % palette.length],
      city: candidateInput.city || evt.city,
      votes: 0,
    };
    return {
      ...evt,
      candidates: [...existing, newCandidate],
    };
  });
}

/**
 * processPayment() — Traite un paiement Mobile Money (Flooz / TMoney / Moov Money)
 */
export function processPayment(
  currentEvents: PayEventItem[],
  currentTransactions: Transaction[],
  currentVotesByDay: DailyVoteStat[],
  input: ProcessPaymentInput
): {
  result: ProcessPaymentResult;
  updatedTransactions: Transaction[];
  updatedVotesByDay: DailyVoteStat[];
} {
  // TODO: Connecter à Supabase ici (Edge Function + Mobile Money Webhook + supabase.from('transactions').insert(...))
  const targetEvent = currentEvents.find((e) => e.id === input.eventId);
  if (!targetEvent) {
    throw new Error('Événement introuvable');
  }

  let amount = 0;
  let details = '';
  let issuedTicket: IssuedTicket | undefined;
  let updatedVotesByDay = [...currentVotesByDay];

  const updatedEvents = currentEvents.map((evt) => {
    if (evt.id !== input.eventId) return evt;

    if (input.type === 'Vote' && evt.type === 'vote') {
      const voteCount = Math.max(1, input.voteCount || 1);
      const unitPrice = evt.votePrice || 100;
      amount = voteCount * unitPrice;

      const candidate = (evt.candidates || []).find((c) => c.id === input.candidateId);
      details = `${voteCount} vote${voteCount > 1 ? 's' : ''} pour ${candidate?.name || 'Candidate'} (#${candidate?.number || '01'})`;

      updatedVotesByDay = currentVotesByDay.map((d, index) =>
        index === currentVotesByDay.length - 1 ? { ...d, votes: d.votes + voteCount } : d
      );

      return {
        ...evt,
        candidates: (evt.candidates || []).map((c) =>
          c.id === input.candidateId ? { ...c, votes: c.votes + voteCount } : c
        ),
      };
    }

    if (input.type === 'Don' && evt.type === 'cagnotte') {
      amount = Math.max(100, input.donationAmount || 500);
      details = 'Contribution solidaire';
      return {
        ...evt,
        collectedAmount: (evt.collectedAmount || 0) + amount,
        donorsCount: (evt.donorsCount || 0) + 1,
      };
    }

    if (input.type === 'Ticket' && evt.type === 'ticket') {
      const tier = (evt.ticketTiers || []).find((t) => t.id === input.tierId);
      const qty = Math.max(1, input.ticketQuantity || 1);
      if (!tier) return evt;

      const available = Math.max(0, tier.totalSeats - tier.soldSeats);
      const actualQty = Math.min(qty, available || qty);
      amount = tier.price * actualQty;
      details = `${actualQty}x Ticket ${tier.name} (${formatFCFA(tier.price)})`;

      const ticketCode = `PE-TKT-${Math.floor(100000 + Math.random() * 899999)}`;
      issuedTicket = {
        code: ticketCode,
        eventId: evt.id,
        eventTitle: evt.title,
        eventDate: evt.date,
        eventCity: evt.city,
        tierId: tier.id,
        tierName: tier.name,
        quantity: actualQty,
        buyerName: input.payerName || 'Client PayEvent',
        buyerPhone: input.phone,
        amountPaid: amount,
        operator: input.operator,
        status: 'Valide',
        issuedAt: new Date().toLocaleString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      return {
        ...evt,
        ticketTiers: (evt.ticketTiers || []).map((t) =>
          t.id === input.tierId ? { ...t, soldSeats: Math.min(t.totalSeats, t.soldSeats + actualQty) } : t
        ),
      };
    }

    return evt;
  });

  const now = new Date();
  const nowLabel = now
    .toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
    .replace(',', ' ·');

  const newTransaction: Transaction = {
    id: `TX-${Math.floor(1000 + Math.random() * 9000)}`,
    eventId: targetEvent.id,
    eventTitle: targetEvent.title,
    userId: input.userId,
    payerName: input.payerName.trim() || 'Anonyme',
    phone: input.phone.trim(),
    amount,
    type: input.type,
    operator: input.operator,
    status: 'Payé',
    date: nowLabel,
    createdAtIso: now.toISOString(),
    details,
    ticketCode: issuedTicket?.code,
    candidateId: input.candidateId,
    voteCount: input.voteCount,
  };

  return {
    result: {
      success: true,
      transaction: newTransaction,
      updatedEvents,
      issuedTicket,
    },
    updatedTransactions: [newTransaction, ...currentTransactions],
    updatedVotesByDay,
  };
}

/**
 * getDashboard() — Agrège les statistiques promoteur (ou globales)
 */
export function getDashboard(
  events: PayEventItem[],
  transactions: Transaction[],
  votesByDay: DailyVoteStat[],
  withdrawnAmount: number
): DashboardData {
  // TODO: Connecter à Supabase ici (supabase.rpc('get_promoter_dashboard', { promoter_id }))
  let totalVotes = 0;
  let totalVoteRevenue = 0;
  let totalCagnotte = 0;
  let totalTicketsSold = 0;
  let totalTicketRevenue = 0;

  for (const evt of events) {
    if (evt.type === 'vote' && evt.candidates) {
      const evtVotes = evt.candidates.reduce((sum, c) => sum + c.votes, 0);
      totalVotes += evtVotes;
      totalVoteRevenue += evtVotes * (evt.votePrice || 100);
    }
    if (evt.type === 'cagnotte') {
      totalCagnotte += evt.collectedAmount || 0;
    }
    if (evt.type === 'ticket' && evt.ticketTiers) {
      for (const tier of evt.ticketTiers) {
        totalTicketsSold += tier.soldSeats;
        totalTicketRevenue += tier.soldSeats * tier.price;
      }
    }
  }

  const totalMoney = totalVoteRevenue + totalCagnotte + totalTicketRevenue;
  const availableBalance = Math.max(0, totalMoney - withdrawnAmount);

  return {
    totalVotes,
    totalMoney,
    totalTicketsSold,
    totalCagnotte,
    withdrawnAmount,
    availableBalance,
    transactions,
    votesByDay,
  };
}

export function requestWithdrawal(
  amount: number,
  _phone: string,
  _operator: PaymentOperator
): { success: boolean; reference: string } {
  // TODO: Connecter à Supabase ici (supabase.from('withdrawals').insert(...))
  return {
    success: amount > 0,
    reference: `RET-${Math.floor(100000 + Math.random() * 900000)}`,
  };
}

export {
  INITIAL_ADS,
  INITIAL_EVENTS,
  INITIAL_SITE_SETTINGS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_TICKETS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS,
  INITIAL_VOTES_BY_DAY,
};
