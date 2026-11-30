import { DailyVoteStat, PayEventItem, Transaction, User } from '../types/payevent';

export const GENERATED_IMAGES = {
  missKpalime: '/src/assets/images/event_miss_kpalime_1796075627644.jpg',
  lomeFestival: '/src/assets/images/event_lome_festival_1796075627440.jpg',
  cagnotteEcole: '/src/assets/images/event_cagnotte_ecole_1796075627842.jpg',
  candidate1: '/src/assets/images/candidate_portrait_1_1796075627894.jpg',
  candidate2: '/src/assets/images/candidate_portrait_2_1796075628450.jpg',
  candidate3: '/src/assets/images/candidate_portrait_3_1796075629328.jpg',
};

export const DEMO_PROMOTER: User = {
  id: 'promo-1',
  name: 'Koffi Mensah',
  phone: '+228 90 45 12 88',
  role: 'promoteur',
  createdAt: '2026-11-01T10:00:00Z',
};

// Liste initiale vide — les événements sont créés par le promoteur
// TODO: Connecter à Supabase ici (charger les événements depuis supabase.from('events').select('*'))
export const INITIAL_EVENTS: PayEventItem[] = [];

// Transactions initiales vides — alimentées en direct par processPayment()
// TODO: Connecter à Supabase ici (charger les transactions depuis supabase.from('transactions').select('*'))
export const INITIAL_TRANSACTIONS: Transaction[] = [];

// Statistiques journalières initialisées à 0
export const INITIAL_VOTES_BY_DAY: DailyVoteStat[] = [
  { day: 'Lun', votes: 0 },
  { day: 'Mar', votes: 0 },
  { day: 'Mer', votes: 0 },
  { day: 'Jeu', votes: 0 },
  { day: 'Ven', votes: 0 },
  { day: 'Sam', votes: 0 },
  { day: 'Auj.', votes: 0 },
];
