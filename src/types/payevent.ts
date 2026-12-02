export type EventType = 'vote' | 'cagnotte' | 'ticket';

export type PaymentOperator = 'Flooz' | 'TMoney' | 'Moov Money';

export type UserStatus = 'En attente' | 'Actif' | 'Bloqué';

export type EventStatus =
  | 'En attente de validation'
  | 'Actif'
  | 'En pause'
  | 'Clôturée'
  | 'Refusé';

export type TransactionStatus = 'Payé' | 'Remboursé';

export type TicketStatus = 'Valide' | 'Annulé';

export type WithdrawalStatus = 'En attente' | 'Validé' | 'Refusé';

export interface WithdrawalRequest {
  id: string;
  eventId?: string;
  eventTitle?: string;
  promoterId: string;
  promoterName: string;
  phone: string;
  operator: PaymentOperator;
  amount: number;
  status: WithdrawalStatus;
  createdAt: string;
}

export type PageId =
  | 'home'
  | 'auth'
  | 'create'
  | 'vote'
  | 'cagnotte'
  | 'ticket'
  | 'dashboard';

export interface User {
  id: string;
  name: string;
  phone: string; // Format +228 ...
  email: string;
  password: string;
  role: 'admin' | 'promoteur' | 'utilisateur';
  status: UserStatus;
  createdAt: string;
}

export interface Candidate {
  id: string;
  eventId: string;
  number: string;
  name: string;
  photo: string; // URL ou '' pour avatar éditorial SVG
  accentColor?: string;
  city?: string;
  votes: number;
}

export interface TicketTier {
  id: string;
  name: string; // Standard, VIP, VVIP
  price: number;
  totalSeats: number;
  soldSeats: number;
  description?: string;
}

export interface PayEventItem {
  id: string;
  promoterId: string;
  promoterName: string;
  title: string;
  type: EventType;
  city: string;
  date: string;
  description: string;
  coverImage: string;
  status: EventStatus;
  commissionPercent?: number;
  createdAt: string;
  // Vote specific
  votePrice?: number;
  candidates?: Candidate[];
  // Cagnotte specific
  goalAmount?: number;
  collectedAmount?: number;
  donorsCount?: number;
  // Ticket specific
  ticketTiers?: TicketTier[];
  featured?: boolean;
}

export interface Transaction {
  id: string;
  eventId: string;
  eventTitle: string;
  userId?: string;
  payerName: string;
  phone: string;
  amount: number;
  type: 'Vote' | 'Don' | 'Ticket';
  operator: PaymentOperator;
  status: TransactionStatus;
  date: string;
  createdAtIso: string;
  details: string;
  ticketCode?: string;
  candidateId?: string;
  voteCount?: number;
}

export interface IssuedTicket {
  code: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventCity: string;
  tierId?: string;
  tierName: string;
  quantity: number;
  buyerName: string;
  buyerPhone: string;
  amountPaid: number;
  operator: PaymentOperator;
  status: TicketStatus;
  issuedAt: string;
}

export interface DailyVoteStat {
  day: string;
  votes: number;
}

export interface DashboardData {
  totalVotes: number;
  totalMoney: number;
  totalTicketsSold: number;
  totalCagnotte: number;
  withdrawnAmount: number;
  availableBalance: number;
  transactions: Transaction[];
  votesByDay: DailyVoteStat[];
}

export interface AdSlotConfig {
  id: string;
  position: 'haut' | 'milieu' | 'bas';
  title: string;
  subtitle: string;
  cta: string;
  sizeLabel: string;
  active: boolean;
}

export interface SiteSettings {
  commissionRate: number; // % par défaut 5
  withdrawalFeePercent: number; // % frais de retrait
  maintenanceMode: boolean;
  adminPassword: string;
}

export interface SupportTicket {
  id: string;
  name: string;
  contact: string;
  subject: string;
  message: string;
  status: 'Ouvert' | 'Résolu';
  createdAt: string;
}

export interface AdminLogEntry {
  id: string;
  action: string;
  timestamp: string;
}
