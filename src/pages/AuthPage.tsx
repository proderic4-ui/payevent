import { FormEvent, useState } from 'react';
import { CheckCircle2, Lock, Phone, User as UserIcon } from 'lucide-react';
import { User } from '../types/payevent';
import { loginUser, registerUser } from '../services/payeventService';

interface AuthPageProps {
  initialMode?: 'login' | 'register';
  onAuthSuccess: (user: User) => void;
  onCancel: () => void;
}

export function AuthPage({
  initialMode = 'register',
  onAuthSuccess,
  onCancel,
}: AuthPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+228 ');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.replace(/\s+/g, '');
    if (cleanPhone.length < 10) {
      setError('Veuillez saisir un numéro WhatsApp valide (+228...).');
      return;
    }
    if (password.length < 4) {
      setError('Le mot de passe doit contenir au moins 4 caractères.');
      return;
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Veuillez indiquer votre nom complet ou nom de structure.');
        return;
      }
      const user = registerUser(name, phone, password);
      onAuthSuccess(user);
    } else {
      const user = loginUser(phone, password);
      onAuthSuccess(user);
    }
  };

  const handleDemoLogin = () => {
    const demoUser = loginUser('+228 90 45 12 88', 'demo1234');
    onAuthSuccess(demoUser);
  };

  return (
    <div className="mx-auto max-w-xl py-4 sm:py-8">
      <div className="rounded-3xl border border-neutral-200 bg-white p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-orange-600">
              Compte gratuit · Accès Promoteur & Participant
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-neutral-950 sm:text-3xl">
              {mode === 'register' ? 'Créer un compte gratuit' : 'Se connecter à PayEvent'}
            </h1>
          </div>
        </div>

        {/* Sélecteur Inscription / Connexion */}
        <div className="mt-6 grid grid-cols-2 gap-1 rounded-full bg-neutral-100 p-1">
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

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'register' && (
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
          )}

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

          <div className="space-y-3 pt-2">
            <button
              type="submit"
              className="h-12 w-full rounded-full bg-orange-500 text-sm font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              {mode === 'register' ? 'Créer mon compte gratuit' : 'Se connecter'}
            </button>

            <button
              type="button"
              onClick={handleDemoLogin}
              className="h-11 w-full rounded-full border border-neutral-300 bg-neutral-50 text-xs font-semibold text-neutral-800 transition-colors hover:border-orange-500 hover:text-orange-600"
            >
              Accès rapide Promoteur Démo (Koffi Mensah · +228 90 45 12 88)
            </button>
          </div>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-5 text-xs text-neutral-500">
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            0 F d’inscription · Paiements Flooz & TMoney activés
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
