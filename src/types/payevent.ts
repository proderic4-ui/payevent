export type EventType = 'vote' | 'cagnotte' | 'ticket';

export type PaymentOperator = 'Flooz' | 'TMoney' | 'Moov Money';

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
  role: 'promoteur' | 'utilisateur';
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
  payerName: string;
  phone: string;
  amount: number;
  type: 'Vote' | 'Don' | 'Ticket';
  operator: PaymentOperator;
  date: string;
  details: string;
  ticketCode?: string;
}

export interface IssuedTicket {
  code: string;
  eventId: string;
  eventTitle: string;
  eventDate: string;
  eventCity: string;
  tierName: string;
  quantity: number;
  buyerName: string;
  buyerPhone: string;
  amountPaid: number;
  operator: PaymentOperator;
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
