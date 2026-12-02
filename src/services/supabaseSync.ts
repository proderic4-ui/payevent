import type { Session } from '@supabase/supabase-js';
import { supabase } from '../supabase.js';
import {
  Candidate,
  DailyVoteStat,
  EventStatus,
  IssuedTicket,
  PayEventItem,
  PaymentOperator,
  TicketTier,
  Transaction,
  TransactionStatus,
  User,
  UserStatus,
  WithdrawalRequest,
  WithdrawalStatus,
} from '../types/payevent';
import { GENERATED_IMAGES, INITIAL_VOTES_BY_DAY } from '../data/mockData';

export const ADMIN_EMAIL = 'payevent228@gmail.com';

/**
 * Vérifie côté client que la session Supabase Auth appartient à l'unique administrateur
 * avec une adresse email vérifiée (Google OAuth ou email confirmé).
 */
export function isVerifiedAdminSession(session: Session | null): boolean {
  if (!session?.user?.email) return false;
  const emailMatches = session.user.email.toLowerCase() === ADMIN_EMAIL;
  const isVerified = Boolean(
    session.user.email_confirmed_at ||
      session.user.confirmed_at ||
      session.user.app_metadata?.provider === 'google' ||
      session.user.user_metadata?.email_verified === true
  );
  return emailMatches && isVerified;
}

export function isPayEventAdminUser(
  user: User | null | undefined,
  session?: Session | null
): boolean {
  if (user) {
    return user.email.trim().toLowerCase() === ADMIN_EMAIL;
  }
  if (session?.user?.email) {
    return session.user.email.trim().toLowerCase() === ADMIN_EMAIL;
  }
  return false;
}

export async function getAuthSessionSupabase(): Promise<Session | null> {
  const { data } = await supabase.auth.getSession();
  return data.session ?? null;
}

export function subscribeAuthStateSupabase(
  callback: (session: Session | null) => void
): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    callback(session);
  });
  return () => data.subscription.unsubscribe();
}

export async function signInWithGoogleSupabase(): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  return { error: error ? error.message : null };
}

export async function signInWithEmailSupabase(
  email: string,
  password: string
): Promise<{ session: Session | null; error: string | null }> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  return {
    session: data.session ?? null,
    error: error ? error.message : null,
  };
}

export async function signUpWithEmailSupabase(
  email: string,
  password: string,
  name: string,
  phone: string
): Promise<{ session: Session | null; error: string | null }> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: { nom: name.trim(), telephone: phone.trim() },
    },
  });
  return {
    session: data.session ?? null,
    error: error ? error.message : null,
  };
}

export async function signOutSupabase(): Promise<void> {
  await supabase.auth.signOut();
}

// Mapping statuts Utilisateur : DB ('en_attente' | 'actif' | 'bloque') <-> UI
export function mapUserStatusFromDb(val?: string): UserStatus {
  const v = (val || '').toLowerCase();
  if (v === 'actif' || v === 'active') return 'Actif';
  if (v === 'bloque' || v === 'bloqué' || v === 'blocked') return 'Bloqué';
  return 'En attente';
}

export function mapUserStatusToDb(status: UserStatus): string {
  if (status === 'Actif') return 'actif';
  if (status === 'Bloqué') return 'bloque';
  return 'en_attente';
}

// Mapping statuts Événement : DB ('en_attente' | 'actif' | 'en_pause' | 'cloturee' | 'refuse') <-> UI
export function mapEventStatusFromDb(val?: string): EventStatus {
  const v = (val || '').toLowerCase();
  if (v === 'actif' || v === 'active') return 'Actif';
  if (v === 'en_pause' || v === 'pause') return 'En pause';
  if (v === 'cloturee' || v === 'clôturée' || v === 'closed') return 'Clôturée';
  if (v === 'refuse' || v === 'refusé' || v === 'rejected') return 'Refusé';
  return 'En attente de validation';
}

export function mapEventStatusToDb(status: EventStatus): string {
  if (status === 'Actif') return 'actif';
  if (status === 'En pause') return 'en_pause';
  if (status === 'Clôturée') return 'cloturee';
  if (status === 'Refusé') return 'refuse';
  return 'en_attente';
}

export function mapTxStatusFromDb(val?: string): TransactionStatus {
  const v = (val || '').toLowerCase();
  if (v === 'rembourse' || v === 'remboursé' || v === 'refunded') return 'Remboursé';
  return 'Payé';
}

export function mapTxStatusToDb(status: TransactionStatus): string {
  return status === 'Remboursé' ? 'rembourse' : 'paye';
}

function mapRowToUser(row: Record<string, unknown>): User {
  const createdRaw = String(row.created_at || new Date().toISOString());
  const createdDate = new Date(createdRaw);
  const formattedDate = Number.isNaN(createdDate.getTime())
    ? createdRaw
    : createdDate.toLocaleDateString('fr-FR');

  const rawRole = String(row.role || '').toLowerCase();
  const mappedRole: User['role'] =
    rawRole === 'admin'
      ? 'admin'
      : rawRole === 'utilisateur'
        ? 'utilisateur'
        : 'promoteur';

  return {
    id: String(row.id),
    name: String(row.nom || row.name || ''),
    phone: String(row.telephone || row.phone || ''),
    email: String(row.email || ''),
    password: String(row.mot_de_passe || row.password || ''),
    role: mappedRole,
    status: mapUserStatusFromDb(String(row.statut || row.status || 'en_attente')),
    createdAt: formattedDate,
  };
}

function mapRowToCandidate(row: Record<string, unknown>): Candidate {
  return {
    id: String(row.id),
    eventId: String(row.event_id || ''),
    number: String(row.numero || row.number || '01'),
    name: String(row.nom || row.name || ''),
    photo: String(row.photo || ''),
    accentColor: row.accent_color ? String(row.accent_color) : '#EA580C',
    city: row.ville ? String(row.ville) : undefined,
    votes: Number(row.nombre_votes ?? row.votes ?? 0),
  };
}

function mapRowToEvent(
  row: Record<string, unknown>,
  allCandidates: Candidate[]
): PayEventItem {
  const eventType = String(row.type || 'vote').toLowerCase() as 'vote' | 'cagnotte' | 'ticket';
  const defaultCover =
    eventType === 'vote'
      ? GENERATED_IMAGES.missKpalime
      : eventType === 'cagnotte'
        ? GENERATED_IMAGES.cagnotteEcole
        : GENERATED_IMAGES.lomeFestival;

  const id = String(row.id);
  const eventCandidates = allCandidates.filter((c) => c.eventId === id);

  let ticketTiers: TicketTier[] | undefined;
  if (Array.isArray(row.ticket_tiers)) {
    ticketTiers = row.ticket_tiers as TicketTier[];
  }

  return {
    id,
    promoterId: String(row.promoter_id || ''),
    promoterName: String(row.promoter_name || 'Promoteur PayEvent'),
    title: String(row.titre || row.title || ''),
    type: eventType,
    city: String(row.ville || row.city || 'Lomé'),
    date: String(row.date_evenement || row.date || ''),
    description: String(row.description || ''),
    coverImage: String(row.cover_image || defaultCover),
    status: mapEventStatusFromDb(String(row.statut || row.status || 'en_attente')),
    commissionPercent:
      row.commission_percent != null ? Number(row.commission_percent) : 10,
    createdAt: String(row.created_at || ''),
    votePrice: row.prix_vote != null ? Number(row.prix_vote) : undefined,
    candidates: eventType === 'vote' ? eventCandidates : undefined,
    goalAmount: row.objectif != null ? Number(row.objectif) : undefined,
    collectedAmount: row.collecte != null ? Number(row.collecte) : 0,
    donorsCount: row.donateurs != null ? Number(row.donateurs) : 0,
    ticketTiers,
    featured: true,
  };
}

function mapRowToTransaction(row: Record<string, unknown>): Transaction {
  const iso = String(row.created_at || new Date().toISOString());
  const d = new Date(iso);
  const dateLabel = Number.isNaN(d.getTime())
    ? iso
    : d
        .toLocaleString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
        .replace(',', ' ·');

  return {
    id: String(row.id),
    eventId: String(row.event_id || ''),
    eventTitle: String(row.event_title || ''),
    userId: row.user_id ? String(row.user_id) : undefined,
    payerName: String(row.payer_name || row.nom || 'Anonyme'),
    phone: String(row.telephone || row.phone || ''),
    amount: Number(row.montant ?? row.amount ?? 0),
    type: String(row.type || 'Vote') as 'Vote' | 'Don' | 'Ticket',
    operator: String(row.operateur || row.operator || 'TMoney') as PaymentOperator,
    status: mapTxStatusFromDb(String(row.statut || row.status || 'paye')),
    date: dateLabel,
    createdAtIso: iso,
    details: String(row.details || ''),
    ticketCode: row.ticket_code ? String(row.ticket_code) : undefined,
    candidateId: row.candidate_id ? String(row.candidate_id) : undefined,
    voteCount: row.vote_count != null ? Number(row.vote_count) : undefined,
  };
}

function mapRowToWithdrawal(row: Record<string, unknown>): WithdrawalRequest {
  const iso = String(row.created_at || new Date().toISOString());
  const d = new Date(iso);
  const dateLabel = Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('fr-FR');
  const rawStatus = String(row.statut || 'en_attente').toLowerCase();
  const status: WithdrawalStatus =
    rawStatus === 'valide' || rawStatus === 'validé'
      ? 'Validé'
      : rawStatus === 'refuse' || rawStatus === 'refusé'
        ? 'Refusé'
        : 'En attente';

  return {
    id: String(row.id),
    eventId: row.event_id ? String(row.event_id) : undefined,
    eventTitle: row.event_title ? String(row.event_title) : undefined,
    promoterId: String(row.promoter_id || ''),
    promoterName: String(row.promoter_name || 'Promoteur'),
    phone: String(row.telephone || ''),
    operator: String(row.operateur || 'TMoney') as PaymentOperator,
    amount: Number(row.montant ?? 0),
    status,
    createdAt: dateLabel,
  };
}

export interface SupabaseSnapshot {
  users: User[];
  events: PayEventItem[];
  transactions: Transaction[];
  issuedTickets: IssuedTicket[];
  votesByDay: DailyVoteStat[];
  withdrawals: WithdrawalRequest[];
  supabaseError: string | null;
}

export async function fetchAllFromSupabase(): Promise<SupabaseSnapshot> {
  const [usersRes, eventsRes, candidatesRes, txRes, wdRes] = await Promise.all([
    supabase.from('users').select('*').order('created_at', { ascending: false }),
    supabase.from('events').select('*').order('created_at', { ascending: false }),
    supabase.from('candidates').select('*').order('numero', { ascending: true }),
    supabase.from('transactions').select('*').order('created_at', { ascending: false }),
    supabase.from('withdrawals').select('*').order('created_at', { ascending: false }),
  ]);

  const firstError =
    usersRes.error || eventsRes.error || candidatesRes.error || txRes.error;

  const users = (usersRes.data || []).map((r) => mapRowToUser(r as Record<string, unknown>));
  const candidates = (candidatesRes.data || []).map((r) =>
    mapRowToCandidate(r as Record<string, unknown>)
  );
  const events = (eventsRes.data || []).map((r) =>
    mapRowToEvent(r as Record<string, unknown>, candidates)
  );
  const transactions = (txRes.data || []).map((r) =>
    mapRowToTransaction(r as Record<string, unknown>)
  );
  const withdrawals = wdRes.error
    ? []
    : (wdRes.data || []).map((r) => mapRowToWithdrawal(r as Record<string, unknown>));

  const issuedTickets: IssuedTicket[] = transactions
    .filter((t) => t.type === 'Ticket' && t.ticketCode)
    .map((t) => {
      const evt = events.find((e) => e.id === t.eventId);
      return {
        code: t.ticketCode!,
        eventId: t.eventId,
        eventTitle: t.eventTitle || evt?.title || 'Événement',
        eventDate: evt?.date || '',
        eventCity: evt?.city || '',
        tierName: t.details.split('(')[0]?.trim() || 'Standard',
        quantity: 1,
        buyerName: t.payerName,
        buyerPhone: t.phone,
        amountPaid: t.amount,
        operator: t.operator,
        status: t.status === 'Remboursé' ? 'Annulé' : 'Valide',
        issuedAt: t.date,
      };
    });

  const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  const now = new Date();
  const votesByDay: DailyVoteStat[] = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    const label = i === 6 ? 'Auj.' : dayNames[d.getDay()];
    const dayVotes = transactions
      .filter((t) => {
        if (t.type !== 'Vote' || t.status !== 'Payé') return false;
        const td = new Date(t.createdAtIso);
        return (
          td.getDate() === d.getDate() &&
          td.getMonth() === d.getMonth() &&
          td.getFullYear() === d.getFullYear()
        );
      })
      .reduce((sum, t) => sum + (t.voteCount || 0), 0);
    return { day: label, votes: dayVotes };
  });

  return {
    users,
    events,
    transactions,
    issuedTickets,
    votesByDay: transactions.length === 0 ? INITIAL_VOTES_BY_DAY : votesByDay,
    withdrawals,
    supabaseError: firstError ? firstError.message : null,
  };
}

export async function dbRegisterUser(user: User): Promise<{ error: string | null }> {
  const { error } = await supabase.from('users').insert({
    id: user.id,
    nom: user.name,
    telephone: user.phone,
    email: user.email,
    mot_de_passe: user.password,
    role: user.role,
    statut: mapUserStatusToDb(user.status),
  });
  return { error: error ? error.message : null };
}

export async function dbUpdateUserStatus(
  userId: string,
  status: UserStatus
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('users')
    .update({ statut: mapUserStatusToDb(status) })
    .eq('id', userId);
  return { error: error ? error.message : null };
}

export async function dbCreateEvent(
  event: PayEventItem,
  initialStatus: EventStatus = 'En attente de validation'
): Promise<{ error: string | null }> {
  const { error: evtError } = await supabase.from('events').insert({
    id: event.id,
    promoter_id: event.promoterId,
    promoter_name: event.promoterName,
    titre: event.title,
    type: event.type,
    ville: event.city,
    date_evenement: event.date,
    description: event.description,
    cover_image: event.coverImage,
    statut: mapEventStatusToDb(initialStatus),
    commission_percent: event.commissionPercent ?? 10,
    prix_vote: event.votePrice ?? null,
    objectif: event.goalAmount ?? null,
    collecte: event.collectedAmount ?? 0,
    donateurs: event.donorsCount ?? 0,
    ticket_tiers: event.ticketTiers ?? null,
  });

  if (evtError) return { error: evtError.message };

  if (event.type === 'vote' && event.candidates && event.candidates.length > 0) {
    const candidateRows = event.candidates.map((c) => ({
      id: c.id,
      event_id: event.id,
      numero: c.number,
      nom: c.name,
      photo: c.photo || '',
      ville: c.city || event.city,
      accent_color: c.accentColor || '#EA580C',
      nombre_votes: c.votes || 0,
    }));
    const { error: candError } = await supabase.from('candidates').insert(candidateRows);
    if (candError) return { error: candError.message };
  }

  return { error: null };
}

export async function dbAddCandidate(candidate: Candidate): Promise<{ error: string | null }> {
  const { error } = await supabase.from('candidates').insert({
    id: candidate.id,
    event_id: candidate.eventId,
    numero: candidate.number,
    nom: candidate.name,
    photo: candidate.photo || '',
    ville: candidate.city || '',
    accent_color: candidate.accentColor || '#EA580C',
    nombre_votes: candidate.votes || 0,
  });
  return { error: error ? error.message : null };
}

export async function dbDeleteCandidate(candidateId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('candidates').delete().eq('id', candidateId);
  return { error: error ? error.message : null };
}

export async function dbUpdateEventStatus(
  eventId: string,
  status: EventStatus
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('events')
    .update({ statut: mapEventStatusToDb(status) })
    .eq('id', eventId);
  return { error: error ? error.message : null };
}

export async function dbUpdateEventCommission(
  eventId: string,
  commissionPercent: number
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('events')
    .update({ commission_percent: commissionPercent })
    .eq('id', eventId);
  return { error: error ? error.message : null };
}

export async function dbEditEvent(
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
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('events')
    .update({
      titre: updates.title,
      description: updates.description,
      ville: updates.city,
      date_evenement: updates.date,
      prix_vote: updates.votePrice ?? null,
      objectif: updates.goalAmount ?? null,
      ticket_tiers: updates.ticketTiers ?? null,
    })
    .eq('id', eventId);

  if (error) return { error: error.message };

  if (updates.candidates && updates.candidates.length > 0) {
    for (const c of updates.candidates) {
      await supabase
        .from('candidates')
        .update({
          numero: c.number,
          nom: c.name,
          photo: c.photo || '',
        })
        .eq('id', c.id);
    }
  }

  return { error: null };
}

export async function dbDeleteEvent(eventId: string): Promise<{ error: string | null }> {
  await supabase.from('candidates').delete().eq('event_id', eventId);
  const { error } = await supabase.from('events').delete().eq('id', eventId);
  return { error: error ? error.message : null };
}

export async function dbRecordTransactionAndSyncEvent(
  tx: Transaction,
  updatedEvent?: PayEventItem
): Promise<{ error: string | null }> {
  const { error: txErr } = await supabase.from('transactions').insert({
    id: tx.id,
    event_id: tx.eventId,
    event_title: tx.eventTitle,
    user_id: tx.userId || null,
    payer_name: tx.payerName,
    telephone: tx.phone,
    montant: tx.amount,
    type: tx.type,
    operateur: tx.operator,
    statut: mapTxStatusToDb(tx.status),
    details: tx.details,
    ticket_code: tx.ticketCode || null,
    candidate_id: tx.candidateId || null,
    vote_count: tx.voteCount ?? null,
    created_at: tx.createdAtIso,
  });

  if (txErr) return { error: txErr.message };

  if (tx.type === 'Vote' && tx.candidateId && updatedEvent?.candidates) {
    const updatedCand = updatedEvent.candidates.find((c) => c.id === tx.candidateId);
    if (updatedCand) {
      const { error: candErr } = await supabase
        .from('candidates')
        .update({ nombre_votes: updatedCand.votes })
        .eq('id', updatedCand.id);
      if (candErr) return { error: candErr.message };
    }
  }

  if (tx.type === 'Don' && updatedEvent) {
    const { error: donErr } = await supabase
      .from('events')
      .update({
        collecte: updatedEvent.collectedAmount ?? 0,
        donateurs: updatedEvent.donorsCount ?? 0,
      })
      .eq('id', updatedEvent.id);
    if (donErr) return { error: donErr.message };
  }

  if (tx.type === 'Ticket' && updatedEvent) {
    const { error: tktErr } = await supabase
      .from('events')
      .update({
        ticket_tiers: updatedEvent.ticketTiers ?? null,
      })
      .eq('id', updatedEvent.id);
    if (tktErr) return { error: tktErr.message };
  }

  return { error: null };
}

export async function dbCreateWithdrawal(
  wd: WithdrawalRequest
): Promise<{ error: string | null }> {
  const { error } = await supabase.from('withdrawals').insert({
    id: wd.id,
    event_id: wd.eventId || null,
    event_title: wd.eventTitle || null,
    promoter_id: wd.promoterId,
    promoter_name: wd.promoterName,
    telephone: wd.phone,
    operateur: wd.operator,
    montant: wd.amount,
    statut: 'en_attente',
  });
  return { error: error ? error.message : null };
}

export async function dbUpdateWithdrawalStatus(
  id: string,
  status: WithdrawalStatus
): Promise<{ error: string | null }> {
  const dbStatus =
    status === 'Validé' ? 'valide' : status === 'Refusé' ? 'refuse' : 'en_attente';
  const { error } = await supabase
    .from('withdrawals')
    .update({ statut: dbStatus })
    .eq('id', id);
  return { error: error ? error.message : null };
}

export async function dbUpdateUserPassword(
  userId: string,
  newPassword: string
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('users')
    .update({ mot_de_passe: newPassword })
    .eq('id', userId);
  return { error: error ? error.message : null };
}

export async function dbEditUser(
  userId: string,
  updates: { name: string; phone: string; email: string }
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('users')
    .update({
      nom: updates.name,
      telephone: updates.phone,
      email: updates.email,
    })
    .eq('id', userId);
  return { error: error ? error.message : null };
}

export async function dbDeleteUser(userId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.from('users').delete().eq('id', userId);
  return { error: error ? error.message : null };
}

export async function dbRefundTransaction(
  tx: Transaction,
  updatedEvent?: PayEventItem
): Promise<{ error: string | null }> {
  const { error: txErr } = await supabase
    .from('transactions')
    .update({ statut: 'rembourse' })
    .eq('id', tx.id);
  if (txErr) return { error: txErr.message };

  if (tx.type === 'Vote' && tx.candidateId && updatedEvent?.candidates) {
    const updatedCand = updatedEvent.candidates.find((c) => c.id === tx.candidateId);
    if (updatedCand) {
      await supabase
        .from('candidates')
        .update({ nombre_votes: updatedCand.votes })
        .eq('id', updatedCand.id);
    }
  }

  if (tx.type === 'Don' && updatedEvent) {
    await supabase
      .from('events')
      .update({
        collecte: updatedEvent.collectedAmount ?? 0,
        donateurs: updatedEvent.donorsCount ?? 0,
      })
      .eq('id', updatedEvent.id);
  }

  return { error: null };
}

export async function dbEditTransaction(
  txId: string,
  updates: { payerName: string; phone: string; amount: number }
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from('transactions')
    .update({
      payer_name: updates.payerName,
      telephone: updates.phone,
      montant: updates.amount,
    })
    .eq('id', txId);
  return { error: error ? error.message : null };
}

