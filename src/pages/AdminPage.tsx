import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import {
  Activity,
  Ban,
  Check,
  CheckCircle2,
  ClipboardList,
  Coins,
  Edit3,
  Eye,
  HeartHandshake,
  History,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  MessageSquareWarning,
  PauseCircle,
  Plus,
  QrCode,
  RotateCcw,
  Settings,
  ShieldCheck,
  Ticket,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  AdSlotConfig,
  AdminLogEntry,
  Candidate,
  EventStatus,
  IssuedTicket,
  PayEventItem,
  SiteSettings,
  SupportTicket,
  Transaction,
  User,
  UserStatus,
} from '../types/payevent';
import { formatCompactNumber, formatFCFA } from '../services/payeventService';
import {
  ADMIN_EMAIL,
  isVerifiedAdminSession,
  signInWithEmailSupabase,
  signInWithGoogleSupabase,
} from '../services/supabaseSync';

type AdminTab =
  | 'dashboard'
  | 'users'
  | 'events'
  | 'transactions'
  | 'cagnottes'
  | 'tickets'
  | 'ads'
  | 'settings'
  | 'support'
  | 'logs';

interface AdminPageProps {
  currentUser: User | null;
  isAdminAuthenticated: boolean;
  onAdminLoginSuccess: (adminUser: User) => void;
  onAdminLogout: () => void;
  onExitAdmin: () => void;
  onDeniedRedirectToDashboard: (message: string) => void;

  users: User[];
  events: PayEventItem[];
  transactions: Transaction[];
  issuedTickets: IssuedTicket[];
  ads: AdSlotConfig[];
  siteSettings: SiteSettings;
  supportTickets: SupportTicket[];
  adminLogs: AdminLogEntry[];

  onUpdateUserStatus: (userId: string, status: UserStatus) => void;
  onUpdateUserPassword: (userId: string, newPassword: string) => void;
  onEditUser: (userId: string, updates: { name: string; phone: string; email: string }) => void;
  onDeleteUser: (userId: string) => void;

  onUpdateEventStatus: (eventId: string, status: EventStatus) => void;
  onUpdateEventCommission: (eventId: string, commissionPercent: number) => void;
  onEditEvent: (
    eventId: string,
    updates: {
      title: string;
      description: string;
      city: string;
      date: string;
      votePrice?: number;
      candidates?: Candidate[];
    }
  ) => void;
  onDeleteEvent: (eventId: string) => void;

  onRefundTransaction: (txId: string) => void;
  onEditTransaction: (
    txId: string,
    updates: { payerName: string; phone: string; amount: number }
  ) => void;

  onCancelTicket: (code: string) => void;
  onEditTicket: (code: string, updates: { buyerName: string; buyerPhone: string }) => void;

  onSaveAd: (ad: AdSlotConfig) => void;
  onDeleteAd: (adId: string) => void;

  onUpdateSiteSettings: (settings: SiteSettings) => void;

  onResolveSupportTicket: (id: string) => void;
  onDeleteSupportTicket: (id: string) => void;
  supabaseStatusError?: string | null;
  onRefreshFromSupabase?: () => void;
}

export function AdminPage({
  currentUser,
  isAdminAuthenticated,
  onAdminLoginSuccess,
  onAdminLogout,
  onExitAdmin,
  onDeniedRedirectToDashboard,
  users,
  events,
  transactions,
  issuedTickets,
  ads,
  siteSettings,
  supportTickets,
  adminLogs,
  onUpdateUserStatus,
  onUpdateUserPassword,
  onEditUser,
  onDeleteUser,
  onUpdateEventStatus,
  onUpdateEventCommission,
  onEditEvent,
  onDeleteEvent,
  onRefundTransaction,
  onEditTransaction,
  onCancelTicket,
  onEditTicket,
  onSaveAd,
  onDeleteAd,
  onUpdateSiteSettings,
  onResolveSupportTicket,
  onDeleteSupportTicket,
  supabaseStatusError,
  onRefreshFromSupabase,
}: AdminPageProps) {
  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loginLoading, setLoginLoading] = useState(false);

  // Navigation
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');

  // Modals / Drawers state
  const [historyUser, setHistoryUser] = useState<User | null>(null);
  const [passwordUser, setPasswordUser] = useState<User | null>(null);
  const [newUserPassword, setNewUserPassword] = useState('');
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const [detailEvent, setDetailEvent] = useState<PayEventItem | null>(null);
  const [editingEvent, setEditingEvent] = useState<PayEventItem | null>(null);
  const [cagnotteDonationsEvent, setCagnotteDonationsEvent] = useState<PayEventItem | null>(null);

  const [txPeriodFilter, setTxPeriodFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  const [qrLookupCode, setQrLookupCode] = useState('');
  const [editingTicket, setEditingTicket] = useState<IssuedTicket | null>(null);

  const [editingAd, setEditingAd] = useState<AdSlotConfig | null>(null);
  const [isNewAd, setIsNewAd] = useState(false);

  const [settingsDraft, setSettingsDraft] = useState<SiteSettings>(siteSettings);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const COMMISSION_PERCENT_OPTIONS = [
    5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
  ] as const;

  // KPI calculations (only paid transactions, using each event's own commissionPercent)
  const adminStats = useMemo(() => {
    const paidTxs = transactions.filter((t) => t.status === 'Payé');
    const eventCommissionById = new Map<string, number>();
    for (const evt of events) {
      eventCommissionById.set(evt.id, evt.commissionPercent ?? 10);
    }
    const totalCollected = paidTxs.reduce((sum, t) => sum + t.amount, 0);
    const totalCommissions = paidTxs.reduce((sum, t) => {
      const rate = eventCommissionById.get(t.eventId) ?? 10;
      return sum + Math.round((t.amount * rate) / 100);
    }, 0);
    return {
      totalUsers: users.length,
      totalEvents: events.length,
      totalCollected,
      totalCommissions,
    };
  }, [users.length, events, transactions]);

  // Filtered transactions by period
  const filteredTransactions = useMemo(() => {
    if (txPeriodFilter === 'all') return transactions;
    const now = new Date();
    return transactions.filter((tx) => {
      const txDate = new Date(tx.createdAtIso);
      if (Number.isNaN(txDate.getTime())) return true;
      const diffMs = now.getTime() - txDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (txPeriodFilter === 'today') {
        return (
          txDate.getDate() === now.getDate() &&
          txDate.getMonth() === now.getMonth() &&
          txDate.getFullYear() === now.getFullYear()
        );
      }
      if (txPeriodFilter === 'week') return diffDays <= 7;
      if (txPeriodFilter === 'month') return diffDays <= 31;
      return true;
    });
  }, [transactions, txPeriodFilter]);

  const cagnottesList = useMemo(
    () => events.filter((e) => e.type === 'cagnotte'),
    [events]
  );

  const qrResult = useMemo(() => {
    const clean = qrLookupCode.trim().toUpperCase();
    if (!clean) return null;
    return issuedTickets.find((t) => t.code.toUpperCase() === clean) || 'NOT_FOUND';
  }, [qrLookupCode, issuedTickets]);

  const handleAdminLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const cleanEmail = loginEmail.trim().toLowerCase();

    if (cleanEmail !== ADMIN_EMAIL) {
      setLoginError("Accès réservé à l'administrateur");
      return;
    }

    setLoginLoading(true);
    const { session, error: authErr } = await signInWithEmailSupabase(
      ADMIN_EMAIL,
      loginPassword
    );

    if (session?.user) {
      setLoginLoading(false);
      const existingAdmin = users.find(
        (u) => u.email.trim().toLowerCase() === ADMIN_EMAIL
      );
      const verifiedAdminUser: User = existingAdmin
        ? { ...existingAdmin, role: 'admin', status: 'Actif' }
        : {
            id: session.user.id,
            name:
              (session.user.user_metadata?.nom as string) || 'Administrateur PayEvent',
            phone: (session.user.user_metadata?.telephone as string) || '+228',
            email: ADMIN_EMAIL,
            password: '',
            role: isVerifiedAdminSession(session) ? 'admin' : 'admin',
            status: 'Actif',
            createdAt: new Date().toLocaleDateString('fr-FR'),
          };
      onAdminLoginSuccess(verifiedAdminUser);
      setLoginPassword('');
      return;
    }

    // Vérification sur la table Supabase "users" pour payevent228@gmail.com
    const adminRow = users.find(
      (u) => u.email.trim().toLowerCase() === ADMIN_EMAIL
    );
    setLoginLoading(false);

    if (adminRow && adminRow.password && adminRow.password === loginPassword) {
      onAdminLoginSuccess({ ...adminRow, role: 'admin' });
      setLoginPassword('');
      return;
    }

    setLoginError(authErr || 'Identifiants administrateur invalides.');
  };

  // ÉCRAN DE CONNEXION ADMIN SÉCURISÉ
  if (!isAdminAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0D0D10] px-4 py-10">
        <div className="w-full max-w-md rounded-3xl border border-neutral-800 bg-white p-7 sm:p-9">
          <div className="flex items-center justify-between">
            <span className="font-display text-2xl font-extrabold tracking-tight text-neutral-950">
              Pay<span className="text-orange-500">Event</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500">
              <ShieldCheck className="h-4 w-4 text-orange-500" />
              Accès Admin
            </span>
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold text-neutral-950">
            Panneau Administrateur
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            Accès réservé exclusivement à l’administrateur unique ({ADMIN_EMAIL}).
          </p>

          <button
            type="button"
            disabled={loginLoading}
            onClick={() => void signInWithGoogleSupabase()}
            className="mt-5 flex min-h-[46px] w-full items-center justify-center gap-3 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-900 hover:bg-neutral-50 disabled:opacity-60"
          >
            <svg className="h-5 w-5" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continuer avec Google
          </button>

          <div className="my-4 flex items-center gap-3 text-xs text-neutral-400">
            <span className="h-px flex-1 bg-neutral-200" />
            <span>ou avec vos identifiants</span>
            <span className="h-px flex-1 bg-neutral-200" />
          </div>

          <form onSubmit={(e) => void handleAdminLoginSubmit(e)} className="space-y-4">
            <div>
              <label htmlFor="adm-email" className="block text-xs font-semibold text-neutral-800">
                Email Administrateur
              </label>
              <input
                id="adm-email"
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder={ADMIN_EMAIL}
                className="mt-1.5 h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="adm-pass" className="block text-xs font-semibold text-neutral-800">
                Mot de passe
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="adm-pass"
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-12 w-full rounded-xl border border-neutral-300 pr-4 pl-10 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            {loginError && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700"
              >
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="h-12 w-full rounded-full bg-orange-500 text-sm font-bold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
            >
              {loginLoading ? 'Vérification...' : 'Se connecter au panneau Admin'}
            </button>
          </form>

          <div className="mt-6 border-t border-neutral-100 pt-4 text-center">
            <button
              type="button"
              onClick={onExitAdmin}
              className="text-xs font-semibold text-neutral-600 hover:text-orange-600"
            >
              ← Retourner sur le site public PayEvent
            </button>
          </div>
        </div>
      </div>
    );
  }

  const sidebarItems: Array<{ id: AdminTab; label: string; Icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard },
    { id: 'users', label: 'Utilisateurs', Icon: Users },
    { id: 'events', label: 'Événements', Icon: ClipboardList },
    { id: 'transactions', label: 'Transactions', Icon: Coins },
    { id: 'cagnottes', label: 'Cagnottes', Icon: HeartHandshake },
    { id: 'tickets', label: 'Tickets', Icon: Ticket },
    { id: 'ads', label: 'Publicités', Icon: Megaphone },
    { id: 'settings', label: 'Paramètres', Icon: Settings },
    { id: 'support', label: 'Support', Icon: MessageSquareWarning },
    { id: 'logs', label: 'Journal Admin', Icon: Activity },
  ];

  const handleCandidatePhotoUpload = (idx: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingEvent || !editingEvent.candidates) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const updated = editingEvent.candidates!.map((c, i) =>
          i === idx ? { ...c, photo: reader.result as string } : c
        );
        setEditingEvent({ ...editingEvent, candidates: updated });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      {/* Header Noir & Orange Admin */}
      <header className="sticky top-0 z-40 border-b border-neutral-800 bg-[#0D0D10] text-white">
        <div className="mx-auto flex min-h-16 max-w-[1440px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              Pay<span className="text-orange-500">Event</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-500/40 bg-orange-500/15 px-3 py-1 text-xs font-semibold text-orange-300">
              <ShieldCheck className="h-3.5 w-3.5 text-orange-400" />
              Connecté en tant que Admin : {currentUser?.email || ADMIN_EMAIL}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {onRefreshFromSupabase && (
              <button
                type="button"
                onClick={onRefreshFromSupabase}
                className="rounded-full border border-neutral-700 bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-neutral-200 hover:border-orange-500 whitespace-nowrap"
              >
                Synchroniser Supabase
              </button>
            )}
            <button
              type="button"
              onClick={onExitAdmin}
              className="rounded-full border border-neutral-700 bg-neutral-900 px-3.5 py-1.5 text-xs font-semibold text-neutral-200 hover:border-orange-500 whitespace-nowrap"
            >
              Voir le site
            </button>
            <button
              type="button"
              onClick={onAdminLogout}
              className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-orange-600 whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" />
              Déconnexion
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px] flex-col lg:flex-row">
        {/* Menu à gauche (Desktop sidebar + Mobile horizontal bar) */}
        <aside className="border-b border-neutral-200 bg-neutral-50 lg:min-h-[calc(100vh-64px)] lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
          <nav
            aria-label="Menu administrateur"
            className="flex gap-1.5 overflow-x-auto p-3 lg:flex-col lg:p-4"
          >
            {sidebarItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`flex min-h-[42px] shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:text-sm ${
                    active
                      ? 'bg-[#0D0D10] text-white'
                      : 'text-neutral-700 hover:bg-neutral-200/70'
                  }`}
                >
                  <Icon className={`h-4 w-4 ${active ? 'text-orange-400' : 'text-neutral-500'}`} />
                  <span>{label}</span>
                  {id === 'users' && users.some((u) => u.status === 'En attente') && (
                    <span className="ml-auto font-mono text-[11px] font-bold text-orange-500">
                      {users.filter((u) => u.status === 'En attente').length}
                    </span>
                  )}
                  {id === 'events' && events.some((e) => e.status === 'En attente de validation') && (
                    <span className="ml-auto font-mono text-[11px] font-bold text-orange-500">
                      {events.filter((e) => e.status === 'En attente de validation').length}
                    </span>
                  )}
                  {id === 'support' && supportTickets.some((s) => s.status === 'Ouvert') && (
                    <span className="ml-auto font-mono text-[11px] font-bold text-orange-500">
                      {supportTickets.filter((s) => s.status === 'Ouvert').length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Contenu principal sur fond blanc */}
        <main className="min-w-0 flex-1 bg-white p-4 sm:p-6 lg:p-8">
          {supabaseStatusError && (
            <div
              role="alert"
              className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 sm:text-sm"
            >
              <strong>Supabase :</strong> {supabaseStatusError}
            </div>
          )}
          {/* 4 CARTES DASHBOARD ADMIN TOUJOURS VISIBLES EN HAUT */}
          <section
            aria-label="Statistiques globales PayEvent"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <p className="text-xs font-semibold text-neutral-500">Total Utilisateurs</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-neutral-950 tabular-nums">
                {formatCompactNumber(adminStats.totalUsers)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {users.filter((u) => u.status === 'En attente').length} en attente
              </p>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <p className="text-xs font-semibold text-neutral-500">Total Événements</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-neutral-950 tabular-nums">
                {formatCompactNumber(adminStats.totalEvents)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {events.filter((e) => e.status === 'En attente de validation').length} à valider
              </p>
            </div>

            <div className="rounded-2xl border border-neutral-200 bg-white p-5">
              <p className="text-xs font-semibold text-neutral-500">Total Argent Collecté</p>
              <p className="mt-2 font-display text-2xl font-extrabold text-neutral-950 tabular-nums sm:text-3xl">
                {formatFCFA(adminStats.totalCollected)}
              </p>
              <p className="mt-1 text-xs text-neutral-500">Hors transactions remboursées</p>
            </div>

            <div className="rounded-2xl border border-neutral-900 bg-[#0D0D10] p-5 text-white">
              <p className="text-xs font-semibold text-neutral-400">
                Total Commissions PayEvent
              </p>
              <p className="mt-2 font-display text-2xl font-extrabold text-orange-400 tabular-nums sm:text-3xl">
                {formatFCFA(adminStats.totalCommissions)}
              </p>
              <p className="mt-1 text-xs text-neutral-400">
                Selon le % de chaque événement (5% à 20%)
              </p>
            </div>
          </section>

          {/* VUE 1 : DASHBOARD RÉSUMÉ */}
          {activeTab === 'dashboard' && (
            <div className="mt-8 space-y-6">
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Actions en attente */}
                <div className="rounded-2xl border border-neutral-200 p-5">
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    Validations en attente
                  </h2>
                  <div className="mt-4 space-y-3 text-sm">
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                      <span>Comptes utilisateurs à approuver</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('users')}
                        className="font-bold text-orange-600 hover:underline tabular-nums"
                      >
                        {users.filter((u) => u.status === 'En attente').length} voir →
                      </button>
                    </div>
                    <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
                      <span>Événements en attente de validation</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('events')}
                        className="font-bold text-orange-600 hover:underline tabular-nums"
                      >
                        {events.filter((e) => e.status === 'En attente de validation').length} voir →
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Messages Support ouverts</span>
                      <button
                        type="button"
                        onClick={() => setActiveTab('support')}
                        className="font-bold text-orange-600 hover:underline tabular-nums"
                      >
                        {supportTickets.filter((s) => s.status === 'Ouvert').length} voir →
                      </button>
                    </div>
                  </div>
                </div>

                {/* Dernières actions Admin */}
                <div className="rounded-2xl border border-neutral-200 p-5">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-lg font-bold text-neutral-950">
                      Dernières activités Admin
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('logs')}
                      className="text-xs font-semibold text-orange-600 hover:underline"
                    >
                      Tout voir
                    </button>
                  </div>
                  {adminLogs.length === 0 ? (
                    <p className="mt-4 text-sm text-neutral-500">
                      Aucune action administrative enregistrée pour le moment.
                    </p>
                  ) : (
                    <ul className="mt-4 space-y-2.5 text-sm">
                      {adminLogs.slice(0, 5).map((log) => (
                        <li
                          key={log.id}
                          className="flex items-center justify-between gap-3 border-b border-neutral-100 pb-2 last:border-0"
                        >
                          <span className="text-neutral-800">{log.action}</span>
                          <span className="shrink-0 font-mono text-xs text-neutral-400 tabular-nums">
                            {log.timestamp}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VUE 2 : GESTION DES UTILISATEURS */}
          {activeTab === 'users' && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold text-neutral-950">
                Gestion des Utilisateurs ({users.length})
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Approuvez les nouveaux comptes pour leur permettre de créer des événements.
              </p>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200">
                <table className="w-full min-w-[820px] border-collapse text-left text-sm">
                  <thead className="bg-neutral-50 text-xs font-semibold text-neutral-600">
                    <tr className="border-b border-neutral-200">
                      <th className="px-4 py-3">Nom</th>
                      <th className="px-4 py-3">Téléphone</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Inscription</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-10 text-center text-neutral-500">
                          Aucun utilisateur inscrit pour le moment.
                        </td>
                      </tr>
                    ) : (
                      users.map((u) => (
                        <tr key={u.id} className="hover:bg-neutral-50">
                          <td className="px-4 py-3.5 font-semibold text-neutral-950">{u.name}</td>
                          <td className="px-4 py-3.5 font-mono text-xs tabular-nums">{u.phone}</td>
                          <td className="px-4 py-3.5 text-xs text-neutral-600">{u.email}</td>
                          <td className="px-4 py-3.5 font-mono text-xs text-neutral-500 tabular-nums">
                            {u.createdAt}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-bold">
                            <span
                              className={
                                u.status === 'Actif'
                                  ? 'text-emerald-700'
                                  : u.status === 'Bloqué'
                                    ? 'text-red-600'
                                    : 'text-amber-700'
                              }
                            >
                              {u.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {u.status !== 'Actif' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateUserStatus(u.id, 'Actif')}
                                  className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  <Check className="h-3 w-3" />
                                  {u.status === 'Bloqué' ? 'Débloquer' : 'Approuver'}
                                </button>
                              )}
                              {u.status !== 'Bloqué' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateUserStatus(u.id, 'Bloqué')}
                                  className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-800 hover:border-red-500 hover:text-red-600"
                                >
                                  <Ban className="h-3 w-3" />
                                  Bloquer
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setHistoryUser(u)}
                                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-neutral-900"
                              >
                                <History className="h-3 w-3" />
                                Historique
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPasswordUser(u);
                                  setNewUserPassword('');
                                }}
                                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-orange-500 hover:text-orange-600"
                              >
                                <KeyRound className="h-3 w-3" />
                                Mot de passe
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingUser({ ...u })}
                                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-orange-500"
                              >
                                <Edit3 className="h-3 w-3" />
                                Modifier
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteUser(u.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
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
            </section>
          )}

          {/* VUE 3 : GESTION DES ÉVÉNEMENTS */}
          {activeTab === 'events' && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold text-neutral-950">
                Gestion des Événements ({events.length})
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Les événements restent masqués du public tant que vous ne cliquez pas sur Activer le Vote / Activer.
              </p>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200">
                <table className="w-full min-w-[840px] border-collapse text-left text-sm">
                  <thead className="bg-neutral-50 text-xs font-semibold text-neutral-600">
                    <tr className="border-b border-neutral-200">
                      <th className="px-4 py-3">Titre</th>
                      <th className="px-4 py-3">Promoteur</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3">Commission %</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {events.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-neutral-500">
                          Aucun événement soumis pour le moment.
                        </td>
                      </tr>
                    ) : (
                      events.map((evt) => (
                        <tr key={evt.id} className="hover:bg-neutral-50">
                          <td className="px-4 py-3.5 font-semibold text-neutral-950">
                            {evt.title}
                            <span className="block text-xs font-normal text-neutral-500">
                              {evt.city}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-neutral-700">
                            {evt.promoterName}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-orange-600 capitalize">
                            {evt.type}
                          </td>
                          <td className="px-4 py-3.5 text-xs text-neutral-600">{evt.date}</td>
                          <td className="px-4 py-3.5 text-xs font-bold">
                            <span
                              className={
                                evt.status === 'Actif'
                                  ? 'text-emerald-700'
                                  : evt.status === 'Refusé'
                                    ? 'text-red-600'
                                    : evt.status === 'En pause'
                                      ? 'text-neutral-600'
                                      : 'text-amber-700'
                              }
                            >
                              {evt.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <select
                              aria-label={`Commission pour ${evt.title}`}
                              value={evt.commissionPercent ?? 10}
                              onChange={(e) =>
                                onUpdateEventCommission(evt.id, Number(e.target.value))
                              }
                              className="h-9 rounded-full border border-neutral-300 bg-white px-3 font-mono text-xs font-bold text-neutral-950 focus:border-orange-500 focus:outline-none tabular-nums"
                            >
                              {COMMISSION_PERCENT_OPTIONS.map((pct) => (
                                <option key={pct} value={pct}>
                                  {pct}%
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {evt.status !== 'Actif' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateEventStatus(evt.id, 'Actif')}
                                  className="inline-flex items-center gap-1 rounded-full bg-orange-500 px-3 py-1 text-xs font-bold text-white hover:bg-orange-600"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  {evt.type === 'vote' ? 'Activer le Vote' : 'Activer'}
                                </button>
                              )}
                              {evt.status === 'Actif' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateEventStatus(evt.id, 'En pause')}
                                  className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-800 hover:border-amber-500"
                                >
                                  <PauseCircle className="h-3 w-3" />
                                  Mettre en Pause
                                </button>
                              )}
                              {evt.status !== 'Refusé' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateEventStatus(evt.id, 'Refusé')}
                                  className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-red-500 hover:text-red-600"
                                >
                                  Refuser
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDetailEvent(evt)}
                                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700"
                              >
                                <Eye className="h-3 w-3" />
                                Détails
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingEvent({
                                    ...evt,
                                    candidates: evt.candidates
                                      ? evt.candidates.map((c) => ({ ...c }))
                                      : undefined,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-orange-500"
                              >
                                <Edit3 className="h-3 w-3" />
                                Modifier
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteEvent(evt.id)}
                                className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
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
            </section>
          )}

          {/* VUE 4 : GESTION DES TRANSACTIONS */}
          {activeTab === 'transactions' && (
            <section className="mt-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-xl font-bold text-neutral-950">
                    Gestion des Transactions ({filteredTransactions.length})
                  </h2>
                  <p className="mt-1 text-sm text-neutral-600">
                    Remboursez ou corrigez toute transaction en cas d’erreur.
                  </p>
                </div>

                <div className="inline-flex flex-wrap gap-1 rounded-full bg-neutral-100 p-1">
                  {(
                    [
                      { id: 'all', label: 'Toutes' },
                      { id: 'today', label: 'Aujourd’hui' },
                      { id: 'week', label: 'Cette semaine' },
                      { id: 'month', label: 'Ce mois' },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTxPeriodFilter(f.id)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                        txPeriodFilter === f.id
                          ? 'bg-neutral-950 text-white'
                          : 'text-neutral-600 hover:text-neutral-950'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200">
                <table className="w-full min-w-[800px] border-collapse text-left text-sm">
                  <thead className="bg-neutral-50 text-xs font-semibold text-neutral-600">
                    <tr className="border-b border-neutral-200">
                      <th className="px-4 py-3">Utilisateur</th>
                      <th className="px-4 py-3">Événement</th>
                      <th className="px-4 py-3 text-right">Montant</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Statut Paiement</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredTransactions.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-neutral-500">
                          Aucune transaction sur cette période.
                        </td>
                      </tr>
                    ) : (
                      filteredTransactions.map((tx) => (
                        <tr key={tx.id} className="hover:bg-neutral-50">
                          <td className="px-4 py-3.5">
                            <span className="font-semibold text-neutral-950">{tx.payerName}</span>
                            <span className="block font-mono text-xs text-neutral-500 tabular-nums">
                              {tx.phone}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-xs text-neutral-700">
                            {tx.eventTitle}
                            <span className="block text-neutral-400">{tx.details}</span>
                          </td>
                          <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums">
                            {formatFCFA(tx.amount)}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-semibold text-orange-600">
                            {tx.type} · {tx.operator}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-xs text-neutral-500 tabular-nums">
                            {tx.date}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-bold">
                            <span
                              className={
                                tx.status === 'Payé' ? 'text-emerald-700' : 'text-red-600'
                              }
                            >
                              {tx.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-1.5">
                              {tx.status === 'Payé' && (
                                <button
                                  type="button"
                                  onClick={() => onRefundTransaction(tx.id)}
                                  className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Rembourser
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setEditingTx({ ...tx })}
                                className="inline-flex items-center gap-1 rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-orange-500"
                              >
                                <Edit3 className="h-3 w-3" />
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
            </section>
          )}

          {/* VUE 5 : GESTION DES CAGNOTTES */}
          {activeTab === 'cagnottes' && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold text-neutral-950">
                Gestion des Cagnottes ({cagnottesList.length})
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Approuvez, bloquez les cagnottes suspectes et consultez la liste des dons.
              </p>

              <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200">
                <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                  <thead className="bg-neutral-50 text-xs font-semibold text-neutral-600">
                    <tr className="border-b border-neutral-200">
                      <th className="px-4 py-3">Cagnotte</th>
                      <th className="px-4 py-3">Promoteur</th>
                      <th className="px-4 py-3 text-right">Collecté / Objectif</th>
                      <th className="px-4 py-3">Statut</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {cagnottesList.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-neutral-500">
                          Aucune cagnotte créée pour le moment.
                        </td>
                      </tr>
                    ) : (
                      cagnottesList.map((c) => (
                        <tr key={c.id} className="hover:bg-neutral-50">
                          <td className="px-4 py-3.5 font-semibold text-neutral-950">{c.title}</td>
                          <td className="px-4 py-3.5 text-xs text-neutral-600">{c.promoterName}</td>
                          <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums">
                            <strong>{formatFCFA(c.collectedAmount || 0)}</strong> /{' '}
                            {formatFCFA(c.goalAmount || 0)}
                          </td>
                          <td className="px-4 py-3.5 text-xs font-bold">
                            <span
                              className={
                                c.status === 'Actif'
                                  ? 'text-emerald-700'
                                  : c.status === 'Refusé'
                                    ? 'text-red-600'
                                    : 'text-amber-700'
                              }
                            >
                              {c.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {c.status !== 'Actif' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateEventStatus(c.id, 'Actif')}
                                  className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700"
                                >
                                  Approuver
                                </button>
                              )}
                              {c.status !== 'Refusé' && (
                                <button
                                  type="button"
                                  onClick={() => onUpdateEventStatus(c.id, 'Refusé')}
                                  className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                                >
                                  Bloquer
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setCagnotteDonationsEvent(c)}
                                className="rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700"
                              >
                                Voir les dons
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingEvent({ ...c })}
                                className="rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-orange-500"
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
            </section>
          )}

          {/* VUE 6 : GESTION DES TICKETS */}
          {activeTab === 'tickets' && (
            <section className="mt-8 space-y-6">
              {/* Vérificateur de QR Code */}
              <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-5">
                <div className="flex items-center gap-2">
                  <QrCode className="h-5 w-5 text-orange-500" />
                  <h2 className="font-display text-lg font-bold text-neutral-950">
                    Vérifier un QR Code Billet
                  </h2>
                </div>
                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <input
                    type="text"
                    value={qrLookupCode}
                    onChange={(e) => setQrLookupCode(e.target.value)}
                    placeholder="Saisissez le code du billet (ex: PE-TKT-123456)"
                    className="h-11 flex-1 rounded-xl border border-neutral-300 bg-white px-4 font-mono text-sm"
                  />
                </div>
                {qrResult === 'NOT_FOUND' && (
                  <p className="mt-3 text-sm font-semibold text-red-600">
                    Billet introuvable dans la base PayEvent.
                  </p>
                )}
                {qrResult && qrResult !== 'NOT_FOUND' && (
                  <div className="mt-3 rounded-xl border border-neutral-200 bg-white p-4 text-sm">
                    <p className="font-bold">
                      Statut :{' '}
                      <span
                        className={
                          qrResult.status === 'Valide' ? 'text-emerald-700' : 'text-red-600'
                        }
                      >
                        {qrResult.status}
                      </span>
                    </p>
                    <p className="mt-1 text-neutral-700">
                      {qrResult.eventTitle} · {qrResult.quantity}x {qrResult.tierName} · Titulaire :{' '}
                      <strong>{qrResult.buyerName}</strong> ({qrResult.buyerPhone})
                    </p>
                  </div>
                )}
              </div>

              {/* Liste des tickets vendus */}
              <div>
                <h2 className="font-display text-xl font-bold text-neutral-950">
                  Tickets vendus ({issuedTickets.length})
                </h2>
                <div className="mt-4 overflow-x-auto rounded-2xl border border-neutral-200">
                  <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                    <thead className="bg-neutral-50 text-xs font-semibold text-neutral-600">
                      <tr className="border-b border-neutral-200">
                        <th className="px-4 py-3">Code QR</th>
                        <th className="px-4 py-3">Acheteur</th>
                        <th className="px-4 py-3">Événement / Pass</th>
                        <th className="px-4 py-3 text-right">Montant</th>
                        <th className="px-4 py-3">Statut</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {issuedTickets.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-neutral-500">
                            Aucun ticket vendu pour le moment.
                          </td>
                        </tr>
                      ) : (
                        issuedTickets.map((t) => (
                          <tr key={t.code} className="hover:bg-neutral-50">
                            <td className="px-4 py-3.5 font-mono text-xs font-bold text-neutral-950">
                              {t.code}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="font-semibold">{t.buyerName}</span>
                              <span className="block font-mono text-xs text-neutral-500">
                                {t.buyerPhone}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-neutral-700">
                              {t.eventTitle} · {t.quantity}x {t.tierName}
                            </td>
                            <td className="px-4 py-3.5 text-right font-mono font-bold tabular-nums">
                              {formatFCFA(t.amountPaid)}
                            </td>
                            <td className="px-4 py-3.5 text-xs font-bold">
                              <span
                                className={
                                  t.status === 'Valide' ? 'text-emerald-700' : 'text-red-600'
                                }
                              >
                                {t.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-end gap-1.5">
                                {t.status === 'Valide' && (
                                  <button
                                    type="button"
                                    onClick={() => onCancelTicket(t.code)}
                                    className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                                  >
                                    Annuler
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setEditingTicket({ ...t })}
                                  className="rounded-full border border-neutral-300 bg-white px-3 py-1 text-xs font-semibold text-neutral-700 hover:border-orange-500"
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
              </div>
            </section>
          )}

          {/* VUE 7 : GESTION DES PUBLICITÉS */}
          {activeTab === 'ads' && (
            <section className="mt-8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-neutral-950">
                    Gestion des Publicités (Haut, Milieu, Bas)
                  </h2>
                  <p className="mt-1 text-sm text-neutral-600">
                    Ajoutez, modifiez ou supprimez les bannières ESPACE PUB affichées sur l’accueil.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsNewAd(true);
                    setEditingAd({
                      id: `ad-${Date.now()}`,
                      position: 'haut',
                      title: '',
                      subtitle: '',
                      cta: 'Découvrir',
                      sizeLabel: 'Bannière Sponsor',
                      active: true,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-orange-500 px-4 py-2 text-xs font-bold text-white hover:bg-orange-600"
                >
                  <Plus className="h-4 w-4" />
                  Ajouter une pub
                </button>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
                {ads.map((ad) => (
                  <div
                    key={ad.id}
                    className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold uppercase text-orange-600">
                          Position : {ad.position}
                        </span>
                        <span className={ad.active ? 'font-bold text-emerald-700' : 'text-neutral-400'}>
                          {ad.active ? 'Active' : 'Masquée'}
                        </span>
                      </div>
                      <h3 className="mt-2 font-display text-base font-bold text-neutral-950">
                        {ad.title}
                      </h3>
                      <p className="mt-1 text-xs text-neutral-600">{ad.subtitle}</p>
                    </div>

                    <div className="mt-4 flex items-center gap-2 border-t border-neutral-100 pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsNewAd(false);
                          setEditingAd({ ...ad });
                        }}
                        className="flex-1 rounded-full border border-neutral-300 py-1.5 text-xs font-semibold text-neutral-800 hover:border-orange-500"
                      >
                        Modifier
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAd(ad.id)}
                        className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                      >
                        Supprimer
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* VUE 8 : PARAMÈTRES DU SITE */}
          {activeTab === 'settings' && (
            <section className="mt-8 max-w-2xl">
              <h2 className="font-display text-xl font-bold text-neutral-950">
                Paramètres du Site PayEvent
              </h2>
              <p className="mt-1 text-sm text-neutral-600">
                Configurez les commissions, les frais de retrait, le mode maintenance et le mot de passe Admin.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onUpdateSiteSettings(settingsDraft);
                  setSettingsSaved(true);
                  setTimeout(() => setSettingsSaved(false), 3000);
                }}
                className="mt-5 space-y-5 rounded-3xl border border-neutral-200 bg-white p-6"
              >
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="set-comm" className="block text-xs font-semibold text-neutral-700">
                      Commission PayEvent (%)
                    </label>
                    <input
                      id="set-comm"
                      type="number"
                      min={0}
                      max={50}
                      step={0.5}
                      value={settingsDraft.commissionRate}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          commissionRate: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 font-mono text-sm font-bold tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="set-wd" className="block text-xs font-semibold text-neutral-700">
                      Frais de retrait (%)
                    </label>
                    <input
                      id="set-wd"
                      type="number"
                      min={0}
                      max={25}
                      step={0.5}
                      value={settingsDraft.withdrawalFeePercent}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          withdrawalFeePercent: Number(e.target.value) || 0,
                        })
                      }
                      className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 font-mono text-sm font-bold tabular-nums"
                    />
                  </div>
                </div>

                <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-700">
                  Administrateur autorisé : <strong className="text-neutral-950">{ADMIN_EMAIL}</strong>{' '}
                  (rôle <code className="font-mono font-bold">admin</code> dans la table{' '}
                  <code className="font-mono font-bold">users</code>).
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
                  <div>
                    <p className="text-sm font-bold text-neutral-950">Mode Maintenance</p>
                    <p className="text-xs text-neutral-600">
                      Affiche « Site en maintenance » à tous les visiteurs publics.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settingsDraft.maintenanceMode}
                    onClick={() =>
                      setSettingsDraft({
                        ...settingsDraft,
                        maintenanceMode: !settingsDraft.maintenanceMode,
                      })
                    }
                    className={`rounded-full px-4 py-2 text-xs font-bold transition-colors ${
                      settingsDraft.maintenanceMode
                        ? 'bg-red-600 text-white'
                        : 'bg-neutral-200 text-neutral-800'
                    }`}
                  >
                    {settingsDraft.maintenanceMode ? 'ACTIVÉ' : 'Désactivé'}
                  </button>
                </div>

                {settingsSaved && (
                  <p className="text-sm font-semibold text-emerald-700">
                    Paramètres enregistrés avec succès.
                  </p>
                )}

                <button
                  type="submit"
                  className="rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
                >
                  Enregistrer les paramètres
                </button>
              </form>
            </section>
          )}

          {/* VUE 9 : SUPPORT ("Signaler un problème") */}
          {activeTab === 'support' && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold text-neutral-950">
                Support — Signalements utilisateurs ({supportTickets.length})
              </h2>
              <div className="mt-4 space-y-3">
                {supportTickets.length === 0 ? (
                  <div className="rounded-2xl border border-neutral-200 p-8 text-center text-sm text-neutral-500">
                    Aucun problème signalé par les utilisateurs pour le moment.
                  </div>
                ) : (
                  supportTickets.map((item) => (
                    <div
                      key={item.id}
                      className="flex flex-col justify-between gap-3 rounded-2xl border border-neutral-200 p-5 sm:flex-row sm:items-center"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={`font-bold ${
                              item.status === 'Résolu' ? 'text-emerald-700' : 'text-orange-600'
                            }`}
                          >
                            {item.status}
                          </span>
                          <span>·</span>
                          <span className="font-semibold text-neutral-900">{item.subject}</span>
                          <span>·</span>
                          <span className="text-neutral-500">{item.createdAt}</span>
                        </div>
                        <p className="mt-1.5 text-sm text-neutral-800">{item.message}</p>
                        <p className="mt-1 text-xs text-neutral-500">
                          Par {item.name} ({item.contact})
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {item.status !== 'Résolu' && (
                          <button
                            type="button"
                            onClick={() => onResolveSupportTicket(item.id)}
                            className="rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                          >
                            Marquer résolu
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onDeleteSupportTicket(item.id)}
                          className="rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                        >
                          Supprimer
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>
          )}

          {/* VUE 10 : JOURNAL D'ACTIVITÉ ADMIN */}
          {activeTab === 'logs' && (
            <section className="mt-8">
              <h2 className="font-display text-xl font-bold text-neutral-950">
                Journal d’activité Admin ({adminLogs.length})
              </h2>
              <div className="mt-4 rounded-2xl border border-neutral-200">
                {adminLogs.length === 0 ? (
                  <p className="p-8 text-center text-sm text-neutral-500">
                    Aucune activité enregistrée pour le moment.
                  </p>
                ) : (
                  <ul className="divide-y divide-neutral-100">
                    {adminLogs.map((log) => (
                      <li
                        key={log.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 text-sm"
                      >
                        <span className="font-medium text-neutral-900">{log.action}</span>
                        <span className="font-mono text-xs text-neutral-500 tabular-nums">
                          {log.timestamp}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* MODAL : HISTORIQUE PAR UTILISATEUR */}
      {historyUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-orange-600">Historique complet</p>
                <h3 className="font-display text-xl font-bold">{historyUser.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryUser(null)}
                className="rounded-full p-2 text-neutral-500 hover:bg-neutral-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {(() => {
              const userEvents = events.filter((e) => e.promoterId === historyUser.id);
              const userVotesReceived = userEvents.reduce(
                (sum, e) =>
                  sum + (e.candidates ? e.candidates.reduce((s, c) => s + c.votes, 0) : 0),
                0
              );
              const userCagnottes = userEvents.filter((e) => e.type === 'cagnotte');
              const userEventIds = new Set(userEvents.map((e) => e.id));
              const userTxs = transactions.filter(
                (t) => t.userId === historyUser.id || userEventIds.has(t.eventId)
              );

              return (
                <div className="mt-4 space-y-5 text-sm">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-neutral-50 p-3">
                      <p className="text-xs text-neutral-500">Événements</p>
                      <p className="font-display text-xl font-bold tabular-nums">{userEvents.length}</p>
                    </div>
                    <div className="rounded-2xl bg-neutral-50 p-3">
                      <p className="text-xs text-neutral-500">Votes reçus</p>
                      <p className="font-display text-xl font-bold tabular-nums">{userVotesReceived}</p>
                    </div>
                    <div className="rounded-2xl bg-neutral-50 p-3">
                      <p className="text-xs text-neutral-500">Cagnottes</p>
                      <p className="font-display text-xl font-bold tabular-nums">{userCagnottes.length}</p>
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-neutral-900">Événements & Cagnottes</h4>
                    {userEvents.length === 0 ? (
                      <p className="mt-1 text-xs text-neutral-500">Aucun événement créé.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-xs">
                        {userEvents.map((e) => (
                          <li key={e.id} className="flex justify-between rounded-xl bg-neutral-50 px-3 py-2">
                            <span className="font-semibold">{e.title} ({e.type})</span>
                            <span>{e.status}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <h4 className="font-semibold text-neutral-900">Transactions liées ({userTxs.length})</h4>
                    {userTxs.length === 0 ? (
                      <p className="mt-1 text-xs text-neutral-500">Aucune transaction.</p>
                    ) : (
                      <ul className="mt-2 space-y-1.5 text-xs">
                        {userTxs.map((t) => (
                          <li key={t.id} className="flex justify-between rounded-xl bg-neutral-50 px-3 py-2">
                            <span>{t.payerName} · {t.details}</span>
                            <span className="font-mono font-bold tabular-nums">{formatFCFA(t.amount)}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODAL : MODIFIER MOT DE PASSE UTILISATEUR */}
      {passwordUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-sm rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                Mot de passe · {passwordUser.name}
              </h3>
              <button type="button" onClick={() => setPasswordUser(null)} className="p-1 text-neutral-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newUserPassword.trim()) return;
                onUpdateUserPassword(passwordUser.id, newUserPassword.trim());
                setPasswordUser(null);
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-neutral-700">
                  Nouveau mot de passe
                </label>
                <input
                  type="text"
                  required
                  value={newUserPassword}
                  onChange={(e) => setNewUserPassword(e.target.value)}
                  placeholder="Tapez le nouveau mot de passe"
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3.5 text-sm"
                />
              </div>
              <button
                type="submit"
                className="h-11 w-full rounded-full bg-orange-500 text-sm font-bold text-white hover:bg-orange-600"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL : MODIFIER UTILISATEUR */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Modifier l’utilisateur</h3>
              <button type="button" onClick={() => setEditingUser(null)} className="p-1 text-neutral-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditUser(editingUser.id, {
                  name: editingUser.name,
                  phone: editingUser.phone,
                  email: editingUser.email,
                });
                setEditingUser(null);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Nom</label>
                <input
                  type="text"
                  required
                  value={editingUser.name}
                  onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Téléphone</label>
                <input
                  type="text"
                  required
                  value={editingUser.phone}
                  onChange={(e) => setEditingUser({ ...editingUser, phone: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Email</label>
                <input
                  type="email"
                  required
                  value={editingUser.email}
                  onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <button
                type="submit"
                className="h-11 w-full rounded-full bg-orange-500 text-sm font-bold text-white hover:bg-orange-600"
              >
                Enregistrer les corrections
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL : VOIR DÉTAILS ÉVÉNEMENT */}
      {detailEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">{detailEvent.title}</h3>
              <button type="button" onClick={() => setDetailEvent(null)} className="p-1 text-neutral-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-neutral-500">
              {detailEvent.type.toUpperCase()} · {detailEvent.city} · {detailEvent.date} · Statut :{' '}
              <strong>{detailEvent.status}</strong> · Commission :{' '}
              <strong>{detailEvent.commissionPercent ?? 10}%</strong>
            </p>
            <p className="mt-3 text-sm text-neutral-700">{detailEvent.description}</p>
            {detailEvent.candidates && (
              <div className="mt-4">
                <p className="text-xs font-semibold text-neutral-700">
                  Candidats ({detailEvent.candidates.length}) · Prix du vote : {detailEvent.votePrice} F
                </p>
                <ul className="mt-2 space-y-1 text-xs">
                  {detailEvent.candidates.map((c) => (
                    <li key={c.id} className="flex justify-between rounded-lg bg-neutral-50 px-3 py-2">
                      <span>#{c.number} {c.name}</span>
                      <span className="font-mono font-bold">{c.votes} votes</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL : MODIFIER ÉVÉNEMENT (Titre, Description, Prix du vote, Photos candidats) */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-xl font-bold">Modifier l’événement</h3>
              <button type="button" onClick={() => setEditingEvent(null)} className="p-1 text-neutral-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditEvent(editingEvent.id, {
                  title: editingEvent.title,
                  description: editingEvent.description,
                  city: editingEvent.city,
                  date: editingEvent.date,
                  votePrice: editingEvent.votePrice,
                  candidates: editingEvent.candidates,
                });
                setEditingEvent(null);
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Titre</label>
                <input
                  type="text"
                  required
                  value={editingEvent.title}
                  onChange={(e) => setEditingEvent({ ...editingEvent, title: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700">Ville</label>
                  <input
                    type="text"
                    value={editingEvent.city}
                    onChange={(e) => setEditingEvent({ ...editingEvent, city: e.target.value })}
                    className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-neutral-700">Date</label>
                  <input
                    type="text"
                    value={editingEvent.date}
                    onChange={(e) => setEditingEvent({ ...editingEvent, date: e.target.value })}
                    className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Description</label>
                <textarea
                  rows={3}
                  value={editingEvent.description}
                  onChange={(e) =>
                    setEditingEvent({ ...editingEvent, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-xl border border-neutral-300 p-3 text-sm"
                />
              </div>

              {editingEvent.type === 'vote' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-neutral-700">
                      Prix du vote (FCFA)
                    </label>
                    <input
                      type="number"
                      min={50}
                      value={editingEvent.votePrice || 100}
                      onChange={(e) =>
                        setEditingEvent({
                          ...editingEvent,
                          votePrice: Number(e.target.value) || 100,
                        })
                      }
                      className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 font-mono text-sm"
                    />
                  </div>

                  {editingEvent.candidates && editingEvent.candidates.length > 0 && (
                    <div className="space-y-2 border-t border-neutral-100 pt-3">
                      <p className="text-xs font-semibold text-neutral-800">
                        Candidats & Photos
                      </p>
                      {editingEvent.candidates.map((cand, idx) => (
                        <div key={cand.id} className="grid grid-cols-12 items-center gap-2 rounded-xl bg-neutral-50 p-2.5">
                          <input
                            type="text"
                            value={cand.number}
                            onChange={(e) => {
                              const next = editingEvent.candidates!.map((c, i) =>
                                i === idx ? { ...c, number: e.target.value } : c
                              );
                              setEditingEvent({ ...editingEvent, candidates: next });
                            }}
                            className="col-span-2 h-9 rounded-lg border border-neutral-300 bg-white px-2 font-mono text-xs"
                          />
                          <input
                            type="text"
                            value={cand.name}
                            onChange={(e) => {
                              const next = editingEvent.candidates!.map((c, i) =>
                                i === idx ? { ...c, name: e.target.value } : c
                              );
                              setEditingEvent({ ...editingEvent, candidates: next });
                            }}
                            className="col-span-6 h-9 rounded-lg border border-neutral-300 bg-white px-2.5 text-xs"
                          />
                          <label className="col-span-4 flex h-9 cursor-pointer items-center justify-center rounded-lg border border-neutral-300 bg-white px-2 text-[11px] font-semibold text-neutral-700 hover:border-orange-500">
                            {cand.photo ? 'Changer photo' : 'Ajouter photo'}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handleCandidatePhotoUpload(idx, e)}
                              className="sr-only"
                            />
                          </label>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              <button
                type="submit"
                className="h-11 w-full rounded-full bg-orange-500 text-sm font-bold text-white hover:bg-orange-600"
              >
                Enregistrer les modifications
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL : MODIFIER TRANSACTION */}
      {editingTx && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Corriger la transaction {editingTx.id}</h3>
              <button type="button" onClick={() => setEditingTx(null)} className="p-1 text-neutral-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditTransaction(editingTx.id, {
                  payerName: editingTx.payerName,
                  phone: editingTx.phone,
                  amount: editingTx.amount,
                });
                setEditingTx(null);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Nom</label>
                <input
                  type="text"
                  required
                  value={editingTx.payerName}
                  onChange={(e) => setEditingTx({ ...editingTx, payerName: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Téléphone</label>
                <input
                  type="text"
                  required
                  value={editingTx.phone}
                  onChange={(e) => setEditingTx({ ...editingTx, phone: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Montant (FCFA)</label>
                <input
                  type="number"
                  min={100}
                  required
                  value={editingTx.amount}
                  onChange={(e) =>
                    setEditingTx({ ...editingTx, amount: Number(e.target.value) || 0 })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 font-mono text-sm"
                />
              </div>
              <button
                type="submit"
                className="h-11 w-full rounded-full bg-orange-500 text-sm font-bold text-white hover:bg-orange-600"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL : VOIR LES DONS D'UNE CAGNOTTE */}
      {cagnotteDonationsEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                Dons · {cagnotteDonationsEvent.title}
              </h3>
              <button
                type="button"
                onClick={() => setCagnotteDonationsEvent(null)}
                className="p-1 text-neutral-500"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-sm">
              {transactions.filter((t) => t.eventId === cagnotteDonationsEvent.id).length === 0 ? (
                <p className="text-neutral-500">Aucun don reçu pour cette cagnotte.</p>
              ) : (
                transactions
                  .filter((t) => t.eventId === cagnotteDonationsEvent.id)
                  .map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between rounded-xl bg-neutral-50 px-4 py-2.5"
                    >
                      <div>
                        <p className="font-semibold">{t.payerName}</p>
                        <p className="font-mono text-xs text-neutral-500">{t.phone} · {t.date}</p>
                      </div>
                      <span className="font-mono font-bold tabular-nums">
                        {formatFCFA(t.amount)}
                      </span>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL : MODIFIER TICKET */}
      {editingTicket && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">Modifier billet {editingTicket.code}</h3>
              <button type="button" onClick={() => setEditingTicket(null)} className="p-1 text-neutral-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onEditTicket(editingTicket.code, {
                  buyerName: editingTicket.buyerName,
                  buyerPhone: editingTicket.buyerPhone,
                });
                setEditingTicket(null);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Nom acheteur</label>
                <input
                  type="text"
                  required
                  value={editingTicket.buyerName}
                  onChange={(e) =>
                    setEditingTicket({ ...editingTicket, buyerName: e.target.value })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Téléphone</label>
                <input
                  type="text"
                  required
                  value={editingTicket.buyerPhone}
                  onChange={(e) =>
                    setEditingTicket({ ...editingTicket, buyerPhone: e.target.value })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 font-mono text-sm"
                />
              </div>
              <button
                type="submit"
                className="h-11 w-full rounded-full bg-orange-500 text-sm font-bold text-white hover:bg-orange-600"
              >
                Enregistrer
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL : AJOUTER / MODIFIER PUBLICITÉ */}
      {editingAd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-md rounded-3xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold">
                {isNewAd ? 'Ajouter une publicité' : 'Modifier la publicité'}
              </h3>
              <button type="button" onClick={() => setEditingAd(null)} className="p-1 text-neutral-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveAd(editingAd);
                setEditingAd(null);
              }}
              className="mt-4 space-y-3"
            >
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Emplacement</label>
                <select
                  value={editingAd.position}
                  onChange={(e) =>
                    setEditingAd({
                      ...editingAd,
                      position: e.target.value as 'haut' | 'milieu' | 'bas',
                    })
                  }
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm"
                >
                  <option value="haut">Haut</option>
                  <option value="milieu">Milieu</option>
                  <option value="bas">Bas</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Titre</label>
                <input
                  type="text"
                  required
                  value={editingAd.title}
                  onChange={(e) => setEditingAd({ ...editingAd, title: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Sous-titre</label>
                <input
                  type="text"
                  required
                  value={editingAd.subtitle}
                  onChange={(e) => setEditingAd({ ...editingAd, subtitle: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-neutral-700">Texte du bouton</label>
                <input
                  type="text"
                  required
                  value={editingAd.cta}
                  onChange={(e) => setEditingAd({ ...editingAd, cta: e.target.value })}
                  className="mt-1 h-11 w-full rounded-xl border border-neutral-300 px-3 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-neutral-800">
                <input
                  type="checkbox"
                  checked={editingAd.active}
                  onChange={(e) => setEditingAd({ ...editingAd, active: e.target.checked })}
                />
                Publicité active sur le site
              </label>
              <button
                type="submit"
                className="h-11 w-full rounded-full bg-orange-500 text-sm font-bold text-white hover:bg-orange-600"
              >
                Enregistrer la publicité
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
