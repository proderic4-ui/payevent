import { ChangeEvent, FormEvent, useState } from 'react';
import { Clock, Plus, ShieldAlert, Trash2, Upload, UserCheck } from 'lucide-react';
import { EventType, PayEventItem, User } from '../types/payevent';
import { formatFCFA } from '../services/payeventService';

interface CreateEventPageProps {
  user: User | null;
  onCreateEvent: (payload: {
    title: string;
    type: EventType;
    city: string;
    date: string;
    description: string;
    votePrice?: number;
    candidates?: Array<{ name: string; number: string; photo?: string }>;
    goalAmount?: number;
    ticketTiers?: Array<{ name: string; price: number; totalSeats: number; description?: string }>;
  }) => PayEventItem;
  onGoHome: () => void;
  onRequireAuth: () => void;
}

interface DraftCandidate {
  name: string;
  number: string;
  photo: string;
}

interface DraftTier {
  name: string;
  price: number;
  totalSeats: number;
  description: string;
}

export function CreateEventPage({
  user,
  onCreateEvent,
  onGoHome,
  onRequireAuth,
}: CreateEventPageProps) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState<EventType>('vote');
  const [city, setCity] = useState('Kpalimé');
  const [date, setDate] = useState('2026-12-20');
  const [description, setDescription] = useState('');

  // Vote state
  const [votePrice, setVotePrice] = useState<number>(100);
  const [candidates, setCandidates] = useState<DraftCandidate[]>([
    { number: '01', name: 'Afiwa Mensah', photo: '' },
    { number: '02', name: 'Dédé Koffi', photo: '' },
  ]);
  const [newCandName, setNewCandName] = useState('');
  const [newCandNumber, setNewCandNumber] = useState('03');
  const [newCandPhoto, setNewCandPhoto] = useState('');

  // Cagnotte state
  const [goalAmount, setGoalAmount] = useState<number>(500000);

  // Ticket state
  const [tiers, setTiers] = useState<DraftTier[]>([
    { name: 'Standard', price: 2000, totalSeats: 200, description: 'Accès général' },
    { name: 'VIP', price: 5000, totalSeats: 80, description: 'Zone réservée + boisson' },
    { name: 'VVIP', price: 10000, totalSeats: 30, description: 'Salon backstage prioritaire' },
  ]);

  const [error, setError] = useState('');
  const [createdEvent, setCreatedEvent] = useState<PayEventItem | null>(null);

  // Vérification stricte : l'utilisateur doit être connecté ET approuvé ('Actif')
  if (!user) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-3xl border border-neutral-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-600">
            <UserCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-neutral-950">
            Connexion requise
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            Créez un compte gratuit ou connectez-vous pour soumettre votre événement à la
            validation de l’administrateur PayEvent.
          </p>
          <button
            type="button"
            onClick={onRequireAuth}
            className="mt-6 rounded-full bg-orange-500 px-7 py-3 text-sm font-bold text-white hover:bg-orange-600"
          >
            Créer un compte / Se connecter
          </button>
        </div>
      </div>
    );
  }

  if (user.status === 'En attente') {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-200 text-amber-800">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-neutral-950">
            Compte en attente d’approbation
          </h1>
          <p className="mt-2 text-sm text-neutral-700">
            Bonjour <strong>{user.name}</strong>. Votre compte est actuellement en statut{' '}
            <strong>En attente</strong>. Vous ne pouvez pas encore créer d’événement tant que
            l’administrateur PayEvent ne l’a pas approuvé.
          </p>
          <button
            type="button"
            onClick={onGoHome}
            className="mt-6 rounded-full bg-neutral-950 px-6 py-3 text-sm font-bold text-white hover:bg-orange-500"
          >
            Retour à l’accueil
          </button>
        </div>
      </div>
    );
  }

  if (user.status === 'Bloqué') {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-100 text-red-700">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-neutral-950">
            Compte bloqué
          </h1>
          <p className="mt-2 text-sm text-neutral-700">
            Votre compte est actuellement bloqué par l’administrateur PayEvent. Veuillez contacter
            le support pour plus d’informations.
          </p>
        </div>
      </div>
    );
  }

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setNewCandPhoto(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddDraftCandidate = () => {
    if (!newCandName.trim()) {
      setError('Veuillez saisir le nom du candidat avant de l’ajouter.');
      return;
    }
    setError('');
    const nextNum = newCandNumber.trim() || String(candidates.length + 1).padStart(2, '0');
    setCandidates((prev) => [
      ...prev,
      { name: newCandName.trim(), number: nextNum, photo: newCandPhoto.trim() },
    ]);
    setNewCandName('');
    setNewCandPhoto('');
    setNewCandNumber(String(candidates.length + 2).padStart(2, '0'));
  };

  const handleRemoveCandidate = (idx: number) => {
    setCandidates((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleTierChange = (idx: number, field: keyof DraftTier, value: string | number) => {
    setTiers((prev) =>
      prev.map((tier, i) => (i === idx ? { ...tier, [field]: value } : tier))
    );
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Veuillez renseigner le nom de l’événement.');
      return;
    }
    if (type === 'vote' && candidates.length === 0) {
      setError('Ajoutez au moins un candidat pour un événement de type Vote.');
      return;
    }

    const formattedDate = date
      ? new Date(date).toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
        })
      : 'À venir';

    const created = onCreateEvent({
      title: title.trim(),
      type,
      city: city.trim() || 'Lomé',
      date: formattedDate,
      description:
        description.trim() ||
        `Événement officiel ${title.trim()} à ${city.trim() || 'Lomé'}.`,
      votePrice: type === 'vote' ? votePrice : undefined,
      candidates: type === 'vote' ? candidates : undefined,
      goalAmount: type === 'cagnotte' ? goalAmount : undefined,
      ticketTiers: type === 'ticket' ? tiers : undefined,
    });

    setCreatedEvent(created);
  };

  if (createdEvent) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="rounded-3xl border border-neutral-200 bg-white p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-100 text-amber-700">
            <Clock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-neutral-950">
            Événement envoyé pour validation
          </h1>
          <p className="mt-2 text-sm text-neutral-600">
            <strong>{createdEvent.title}</strong> ({createdEvent.city}) a été enregistré avec le
            statut <strong className="text-amber-700">En attente de validation</strong>. Il
            apparaîtra sur l’accueil et ouvrira au public dès que l’administrateur PayEvent l’aura
            activé.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="rounded-full bg-orange-500 px-6 py-3 text-sm font-bold text-white hover:bg-orange-600"
            >
              Retour à l’accueil
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl pb-12">
      <div>
        <p className="text-xs font-semibold text-orange-600">Espace Promoteur · {user.name}</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
          Créer un événement
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Configurez votre concours de votes, cagnotte ou billetterie. L’événement sera soumis à
          validation administrateur avant publication.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-6 rounded-3xl border border-neutral-200 bg-white p-5 sm:p-8">
        <div>
          <span className="block text-sm font-semibold text-neutral-900">Type d’événement</span>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'vote', label: 'Vote / Concours' },
                { id: 'cagnotte', label: 'Cagnotte' },
                { id: 'ticket', label: 'Billetterie' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setType(opt.id)}
                className={`min-h-[48px] rounded-2xl border px-3 py-2 text-xs font-bold transition-colors sm:text-sm ${
                  type === opt.id
                    ? 'border-orange-500 bg-orange-500 text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-300'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="evt-title" className="block text-sm font-semibold text-neutral-800">
              Nom de l’événement
            </label>
            <input
              id="evt-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Exemple : Miss Kpalimé 2026"
              className="mt-1.5 h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="evt-city" className="block text-sm font-semibold text-neutral-800">
              Ville
            </label>
            <input
              id="evt-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Kpalimé, Lomé, Kara..."
              className="mt-1.5 h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="evt-date" className="block text-sm font-semibold text-neutral-800">
              Date de l’événement
            </label>
            <input
              id="evt-date"
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 h-12 w-full rounded-xl border border-neutral-300 px-4 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="evt-desc" className="block text-sm font-semibold text-neutral-800">
              Description
            </label>
            <textarea
              id="evt-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Présentez votre événement, le lieu exact et les informations utiles pour le public..."
              className="mt-1.5 w-full rounded-xl border border-neutral-300 p-3.5 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
            />
          </div>
        </div>

        {type === 'vote' && (
          <div className="space-y-5 border-t border-neutral-200 pt-6">
            <div>
              <span className="block text-sm font-semibold text-neutral-900">
                Prix d’un vote (FCFA)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {[100, 200, 500].map((price) => (
                  <button
                    key={price}
                    type="button"
                    onClick={() => setVotePrice(price)}
                    className={`min-h-[42px] rounded-full border px-5 py-2 text-sm font-bold tabular-nums transition-colors ${
                      votePrice === price
                        ? 'border-neutral-950 bg-neutral-950 text-white'
                        : 'border-neutral-300 bg-white text-neutral-800 hover:border-orange-500'
                    }`}
                  >
                    {price} F
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-semibold text-neutral-900">
                Candidats ({candidates.length})
              </h2>

              <div className="mt-3 grid grid-cols-1 gap-3 rounded-2xl bg-neutral-50 p-4 sm:grid-cols-12">
                <div className="sm:col-span-2">
                  <label htmlFor="cand-num" className="block text-xs font-medium text-neutral-600">
                    Numéro
                  </label>
                  <input
                    id="cand-num"
                    type="text"
                    value={newCandNumber}
                    onChange={(e) => setNewCandNumber(e.target.value)}
                    placeholder="03"
                    className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 font-mono text-sm"
                  />
                </div>
                <div className="sm:col-span-5">
                  <label htmlFor="cand-name" className="block text-xs font-medium text-neutral-600">
                    Nom du candidat
                  </label>
                  <input
                    id="cand-name"
                    type="text"
                    value={newCandName}
                    onChange={(e) => setNewCandName(e.target.value)}
                    placeholder="Ex: Mawusi Agbéko"
                    className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-xs font-medium text-neutral-600">
                    Photo (optionnel)
                  </label>
                  <label
                    htmlFor="cand-photo-file"
                    className="mt-1 flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-700 hover:border-orange-500"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {newCandPhoto ? 'Photo chargée' : 'Importer'}
                    <input
                      id="cand-photo-file"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="flex items-end sm:col-span-2">
                  <button
                    type="button"
                    onClick={handleAddDraftCandidate}
                    className="flex h-11 w-full items-center justify-center gap-1 rounded-xl bg-neutral-950 px-3 text-xs font-bold text-white hover:bg-orange-500"
                  >
                    <Plus className="h-4 w-4" />
                    Ajouter
                  </button>
                </div>
              </div>

              {candidates.length > 0 && (
                <ul className="mt-3 divide-y divide-neutral-100 rounded-2xl border border-neutral-200">
                  {candidates.map((cand, idx) => (
                    <li
                      key={`${cand.number}-${idx}`}
                      className="flex items-center justify-between gap-3 px-4 py-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="font-mono text-xs font-bold text-orange-600 tabular-nums">
                          #{cand.number}
                        </span>
                        <span className="truncate text-sm font-semibold text-neutral-900">
                          {cand.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveCandidate(idx)}
                        aria-label={`Supprimer ${cand.name}`}
                        className="rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {type === 'cagnotte' && (
          <div className="space-y-4 border-t border-neutral-200 pt-6">
            <div>
              <label htmlFor="cagnotte-goal" className="block text-sm font-semibold text-neutral-800">
                Objectif à collecter (FCFA)
              </label>
              <input
                id="cagnotte-goal"
                type="number"
                min={5000}
                step={5000}
                value={goalAmount}
                onChange={(e) => setGoalAmount(Number(e.target.value) || 0)}
                className="mt-1.5 h-12 w-full rounded-xl border border-neutral-300 px-4 font-mono text-base font-bold text-neutral-950 tabular-nums focus:border-orange-500 focus:outline-none"
              />
              <p className="mt-1.5 text-xs text-neutral-500">
                Objectif affiché : <strong className="text-neutral-900">{formatFCFA(goalAmount)}</strong>
              </p>
            </div>
          </div>
        )}

        {type === 'ticket' && (
          <div className="space-y-4 border-t border-neutral-200 pt-6">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900">
                Catégories de tickets & places
              </h2>
              <button
                type="button"
                onClick={() =>
                  setTiers((prev) => [
                    ...prev,
                    { name: 'Pass Groupe', price: 15000, totalSeats: 20, description: 'Accès 4 personnes' },
                  ])
                }
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter une catégorie
              </button>
            </div>

            <div className="space-y-3">
              {tiers.map((tier, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-neutral-600">Nom</label>
                    <input
                      type="text"
                      value={tier.name}
                      onChange={(e) => handleTierChange(idx, 'name', e.target.value)}
                      className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label className="block text-xs font-medium text-neutral-600">
                      Prix (FCFA)
                    </label>
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={tier.price}
                      onChange={(e) => handleTierChange(idx, 'price', Number(e.target.value) || 0)}
                      className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 font-mono text-sm tabular-nums"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-xs font-medium text-neutral-600">Places</label>
                    <input
                      type="number"
                      min={1}
                      value={tier.totalSeats}
                      onChange={(e) =>
                        handleTierChange(idx, 'totalSeats', Number(e.target.value) || 1)
                      }
                      className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 font-mono text-sm tabular-nums"
                    />
                  </div>
                  <div className="flex items-end justify-end sm:col-span-1">
                    {tiers.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setTiers((prev) => prev.filter((_, i) => i !== idx))}
                        className="rounded-lg p-2 text-neutral-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Retirer cette catégorie"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
          >
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-neutral-100 pt-4">
          <button
            type="submit"
            className="min-h-[48px] rounded-full bg-orange-500 px-8 py-3 text-sm font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
          >
            Soumettre à validation
          </button>
        </div>
      </form>
    </div>
  );
}
