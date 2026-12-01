import {
  AdSlotConfig,
  DailyVoteStat,
  IssuedTicket,
  PayEventItem,
  SiteSettings,
  SupportTicket,
  Transaction,
  User,
} from '../types/payevent';

export const GENERATED_IMAGES = {
  missKpalime: '/src/assets/images/event_miss_kpalime_1796075627644.jpg',
  lomeFestival: '/src/assets/images/event_lome_festival_1796075627440.jpg',
  cagnotteEcole: '/src/assets/images/event_cagnotte_ecole_1796075627842.jpg',
  candidate1: '/src/assets/images/candidate_portrait_1_1796075627894.jpg',
  candidate2: '/src/assets/images/candidate_portrait_2_1796075628450.jpg',
  candidate3: '/src/assets/images/candidate_portrait_3_1796075629328.jpg',
};

// TODO: Connecter à Supabase ici (tables users, events, transactions, tickets, ads, settings, support)
export const INITIAL_USERS: User[] = [];

export const INITIAL_EVENTS: PayEventItem[] = [];

export const INITIAL_TRANSACTIONS: Transaction[] = [];

export const INITIAL_TICKETS: IssuedTicket[] = [];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [];

export const INITIAL_VOTES_BY_DAY: DailyVoteStat[] = [
  { day: 'Lun', votes: 0 },
  { day: 'Mar', votes: 0 },
  { day: 'Mer', votes: 0 },
  { day: 'Jeu', votes: 0 },
  { day: 'Ven', votes: 0 },
  { day: 'Sam', votes: 0 },
  { day: 'Auj.', votes: 0 },
];

export const INITIAL_ADS: AdSlotConfig[] = [
  {
    id: 'ad-haut',
    position: 'haut',
    title: 'FastPays Business — Encaissez vos paiements Mobile Money en 2 secondes',
    subtitle: 'Partenaire officiel des promoteurs au Togo, Bénin et Côte d’Ivoire',
    cta: 'Découvrir',
    sizeLabel: '728 × 90 · Haut de page',
    active: true,
  },
  {
    id: 'ad-milieu',
    position: 'milieu',
    title: 'Annoncez votre événement devant les participants actifs',
    subtitle: 'Campagnes ciblées par ville (Lomé, Kpalimé, Kara, Sokodé)',
    cta: 'Réserver ce bloc',
    sizeLabel: 'Bannière Milieu · Sponsoring',
    active: true,
  },
  {
    id: 'ad-bas',
    position: 'bas',
    title: 'Moov Money Flooz & Mixx by Yas — Retraits rapides sur votre numéro',
    subtitle: 'Activez votre compte promoteur PayEvent gratuitement dès aujourd’hui',
    cta: 'En savoir plus',
    sizeLabel: '728 × 90 · Pied de page',
    active: true,
  },
];

export const INITIAL_SITE_SETTINGS: SiteSettings = {
  commissionRate: 5,
  withdrawalFeePercent: 2,
  maintenanceMode: false,
  adminPassword: 'Admin1234',
};
