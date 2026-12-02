import { FormEvent, useState } from 'react';
import { CheckCircle2, Clock, Lock, Mail, Phone, User as UserIcon } from 'lucide-react';
import { User } from '../types/payevent';
import { loginUser, registerUser } from '../services/payeventService';
import {
  ADMIN_EMAIL,
  isVerifiedAdminSession,
  signInWithEmailSupabase,
  signInWithGoogleSupabase,
  signUpWithEmailSupabase,
} from '../services/supabaseSync';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  users: User[];
  onRegisterUser: (user: User) => void;
  onAuthSuccess: (user: User) => void;
  onCancel: () => void;
}

export function AuthPage({
  initialMode = 'register',
  users,
  onRegisterUser,
  onAuthSuccess,
  onCancel,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+228 ');
  const [email, setEmail] = useState('');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingUser, setPendingUser] = useState<User | null>(null);

  const handleGoogleLogin = async () => {
    setError('');
    setLoading(true);
    const { error: oauthErr } = await signInWithGoogleSupabase();
    if (oauthErr) {
      setError(`Connexion Google impossible : ${oauthErr}`);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (mode === 'register') {
      const cleanPhone = phone.replace(/\s+/g, '');
      if (name.trim().length < 2) {
        setError('Veuillez indiquer votre nom complet ou nom de structure.');
        return;
      }
      if (cleanPhone.length < 10) {
        setError('Veuillez saisir un numéro WhatsApp valide (+228...).');
        return;
      }
      if (!email.includes('@')) {
        setError('Veuillez saisir une adresse email valide.');
        return;
      }
      if (email.trim().toLowerCase() === ADMIN_EMAIL) {
        setError('Cette adresse email est réservée à l’administrateur PayEvent.');
        return;
      }
      if (password.length < 6) {
        setError('Le mot de passe doit contenir au moins 6 caractères.');
        return;
      }

      const duplicate = users.find(
        (u) =>
          u.email.toLowerCase() === email.trim().toLowerCase() ||
          u.phone.replace(/\s+/g, '') === cleanPhone
      );
      if (duplicate) {
        setError('Un compte existe déjà avec cet email ou ce numéro WhatsApp.');
        return;
      }

      setLoading(true);
      const { error: authErr } = await signUpWithEmailSupabase(
        email,
        password,
        name,
        phone
      );
      setLoading(false);

      if (authErr && !authErr.toLowerCase().includes('already registered')) {
        setError(authErr);
        return;
      }

      const newUser = registerUser(name, phone, email, password);
      onRegisterUser(newUser);
      setPendingUser(newUser);
      return;
    }

    // Mode connexion
    setLoading(true);
    const identifier = loginIdentifier.trim();
    if (identifier.includes('@')) {
      const { session, error: authErr } = await signInWithEmailSupabase(
        identifier,
        password
      );
      if (session?.user) {
        setLoading(false);
        const existingProfile = users.find(
          (u) => u.email.toLowerCase() === identifier.toLowerCase()
        );
        if (existingProfile?.status === 'Bloqué') {
          setError('Ce compte a été bloqué par l’administrateur PayEvent.');
          return;
        }
        const isVerifiedAdmin = isVerifiedAdminSession(session);
        onAuthSuccess(
          existingProfile || {
            id: session.user.id,
            name:
              (session.user.user_metadata?.nom as string) ||
              session.user.email?.split('@')[0] ||
              'Utilisateur',
            phone: (session.user.user_metadata?.telephone as string) || '+228',
            email: session.user.email || identifier,
            password: '',
            role: isVerifiedAdmin ? 'admin' : 'promoteur',
            status: isVerifiedAdmin ? 'Actif' : 'En attente',
            createdAt: new Date().toLocaleDateString('fr-FR'),
          }
        );
        return;
      }

      // Fallback sur la table users si le compte existe uniquement en base publique
      const res = loginUser(users, identifier, password);
      setLoading(false);
      if (res.user) {
        onAuthSuccess(res.user);
        return;
      }
      setError(authErr || res.error || 'Email ou mot de passe incorrect.');
      return;
    }

    const res = loginUser(users, identifier, password);
    setLoading(false);
    if (res.error || !res.user) {
      setError(res.error || 'Connexion impossible.');
      return;
    }
    onAuthSuccess(res.user);
  };

  if (pendingUser) {
    return (
      <div className="mx-auto max-w-xl py-6 sm:py-10">
        <div className="rounded-3xl border border-neutral-200 bg-white p-6 text-center sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-neutral-950">
            Compte créé — En attente de validation
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Bienvenue <strong>{pendingUser.name}</strong>. Votre compte est actuellement en statut{' '}
            <strong className="text-amber-700">En attente</strong>. Vérifiez votre boîte mail si
            demandé, et vous pourrez créer des événements dès validation par l’administrateur.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => onAuthSuccess(pendingUser)}
              className="rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Accéder à mon espace
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="rounded-full border border-neutral-300 bg-white px-6 py-3 text-sm font-semibold text-neutral-800 hover:border-neutral-900"
            >
              Retour à l’accueil
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl py-4 sm:py-8">
      <div className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-8">
        <div>
          <p className="text-xs font-semibold text-orange-600">
            Compte gratuit · Accès Promoteur & Participant
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-neutral-950 sm:text-3xl">
            {mode === 'register' ? 'Créer un compte gratuit' : 'Se connecter à PayEvent'}
          </h1>
        </div>

        {/* Connexion réelle Google via Supabase Auth */}
        <div className="mt-5">
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogleLogin()}
            className="flex min-h-[48px] w-full items-center justify-center gap-3 rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-900 hover:bg-neutral-50 disabled:opacity-60"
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

          <div className="my-5 flex items-center gap-3 text-xs text-neutral-400">
            <span className="h-px flex-1 bg-neutral-200" />
            <span>ou par email / WhatsApp</span>
            <span className="h-px flex-1 bg-neutral-200" />
          </div>
        </div>

        {/* Sélecteur Inscription / Connexion */}
        <div className="grid grid-cols-2 gap-1 rounded-full bg-neutral-100 p-1">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`min-h-[42px] rounded-full text-sm font-semibold transition-colors ${
              mode === 'register'
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Créer un compte
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`min-h-[42px] rounded-full text-sm font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-neutral-950 text-white'
                : 'text-neutral-600 hover:text-neutral-950'
            }`}
          >
            Se connecter
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
          {mode === 'register' ? (
            <>
              <div>
                <label htmlFor="auth-name" className="block text-sm font-semibold text-neutral-800">
                  Nom complet ou nom du comité
                </label>
                <div className="relative mt-1.5">
                  <UserIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ex: Koffi Mensah / Comité Miss Kloto"
                    className="h-12 w-full rounded-xl border border-neutral-300 pr-4 pl-11 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-phone" className="block text-sm font-semibold text-neutral-800">
                  Téléphone WhatsApp (+228)
                </label>
                <div className="relative mt-1.5">
                  <Phone className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="auth-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+228 90 45 12 88"
                    className="h-12 w-full rounded-xl border border-neutral-300 pr-4 pl-11 font-mono text-sm text-neutral-950 tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-email" className="block text-sm font-semibold text-neutral-800">
                  Adresse email
                </label>
                <div className="relative mt-1.5">
                  <Mail className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="koffi@exemple.com"
                    className="h-12 w-full rounded-xl border border-neutral-300 pr-4 pl-11 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
                  />
                </div>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="auth-id" className="block text-sm font-semibold text-neutral-800">
                Email ou Téléphone WhatsApp (+228)
              </label>
              <div className="relative mt-1.5">
                <UserIcon className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  id="auth-id"
                  type="text"
                  required
                  value={loginIdentifier}
                  onChange={(e) => setLoginIdentifier(e.target.value)}
                  placeholder="koffi@exemple.com ou +228 90 45 12 88"
                  className="h-12 w-full rounded-xl border border-neutral-300 pr-4 pl-11 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-sm font-semibold text-neutral-800">
              Mot de passe
            </label>
            <div className="relative mt-1.5">
              <Lock className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-neutral-400" />
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-12 w-full rounded-xl border border-neutral-300 pr-4 pl-11 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
            >
              {error}
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className="h-12 w-full rounded-full bg-orange-500 text-sm font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 disabled:opacity-60"
            >
              {loading
                ? 'Connexion en cours...'
                : mode === 'register'
                  ? 'Créer mon compte gratuit'
                  : 'Se connecter'}
            </button>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-5 text-xs text-neutral-500">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            0 F d’inscription · Validation rapide par l’administrateur
          </span>
          <button
            type="button"
            onClick={onCancel}
            className="font-semibold text-neutral-700 hover:text-neutral-950"
          >
            Retour à l’accueil
          </button>
        </div>
      </div>
    </div>
  );
}
