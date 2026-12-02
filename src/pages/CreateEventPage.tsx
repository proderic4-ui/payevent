import { ChangeEvent, FormEvent, useState } from 'react';
import {
  Check,
  Clock,
  HeartHandshake,
  Plus,
  QrCode,
  ShieldAlert,
  Ticket,
  Trash2,
  Upload,
  UserCheck,
  Vote,
} from 'lucide-react';
import { EventType, PayEventItem, User } from '../types/payevent';
import { formatFCFA } from '../services/payeventService';
import { TicketQrCode } from '../components/TicketQrCode';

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
  const [type, setType] = useState<EventType | null>(null);
  const [title, setTitle] = useState('');
  const [city, setCity] = useState('Kpalimé');
  const [date, setDate] = useState('2026-12-20');
  const [description, setDescription] = useState('');

  // Vote state
  const [votePrice, setVotePrice] = useState<number>(100);
  const [candidates, setCandidates] = useState<DraftCandidate[]>([]);
  const [newCandName, setNewCandName] = useState('');
  const [newCandNumber, setNewCandNumber] = useState('01');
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

  const handleSelectType = (selected: EventType) => {
    setType(selected);
    setError('');
    if (selected === 'vote' && city === 'Lomé') setCity('Kpalimé');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!type) {
      setError('Veuillez d’abord choisir un type d’événement : VOTE, TICKET ou CAGNOTTE.');
      return;
    }

    if (!title.trim()) {
      setError('Veuillez renseigner le nom de l’événement.');
      return;
    }

    if (type === 'vote' && candidates.length === 0) {
      setError('Ajoutez au moins un candidat pour un événement de type Vote.');
      return;
    }

    if (type === 'ticket' && tiers.some((t) => !t.name.trim() || t.price <= 0 || t.totalSeats <= 0)) {
      setError('Veuillez renseigner un nom, un prix et une quantité valides pour chaque ticket.');
      return;
    }

    if (type === 'cagnotte' && goalAmount < 1000) {
      setError('Veuillez saisir un objectif valide pour la cagnotte (minimum 1 000 FCFA).');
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
            <strong>{createdEvent.title}</strong> ({createdEvent.city}) a été enregistré dans la
            catégorie{' '}
            <strong className="uppercase text-orange-600">{createdEvent.type}</strong> avec le
            statut <strong className="text-amber-700">En attente de validation</strong>. Il
            apparaîtra sur l’accueil et sa page dédiée dès que l’administrateur PayEvent l’aura
            activé.
          </p>

          {createdEvent.type === 'ticket' && (
            <div className="mt-6 flex flex-col items-center gap-2 rounded-2xl bg-neutral-950 p-5 text-white">
              <p className="text-xs font-semibold text-orange-400">
                Exemple de QR Code généré pour vos acheteurs
              </p>
              <TicketQrCode value={`PE-TKT-${createdEvent.id.slice(-6).toUpperCase()}`} size={130} />
            </div>
          )}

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

  const eventTypeCards: Array<{
    id: EventType;
    badge: string;
    title: string;
    subtitle: string;
    Icon: typeof Vote;
  }> = [
    {
      id: 'vote',
      badge: 'VOTE',
      title: 'Concours de vote',
      subtitle: 'Ajoutez vos candidats (photo & nom) et fixez le prix du vote.',
      Icon: Vote,
    },
    {
      id: 'ticket',
      badge: 'TICKET',
      title: 'Vente de tickets en ligne',
      subtitle: 'Définissez vos prix, quantités et générez des billets QR Code.',
      Icon: Ticket,
    },
    {
      id: 'cagnotte',
      badge: 'CAGNOTTE',
      title: 'Cagnotte solidaire',
      subtitle: 'Fixez un objectif en FCFA et collectez des dons en direct.',
      Icon: HeartHandshake,
    },
  ];

  const sampleQrValue = `PE-TKT-${(title.trim() || 'EVENT')
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 6) || 'DEMO'}-001`;

  return (
    <div className="mx-auto max-w-3xl pb-12">
      <div>
        <p className="text-xs font-semibold text-orange-600">Espace Promoteur · {user.name}</p>
        <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
          Nouvel événement
        </h1>
        <p className="mt-1 text-sm text-neutral-600">
          Choisissez d’abord la catégorie de votre événement. Chaque type possède son propre
          formulaire et son propre suivi.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-6 rounded-3xl border border-neutral-200 bg-white p-5 sm:p-8"
      >
        {/* ÉTAPE 1 OBLIGATOIRE : 3 GRANDES CARTES À CLIQUER */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-extrabold text-neutral-950 sm:text-xl">
              Quel type d’événement veux-tu créer ?
            </h2>
            <span className="text-xs font-bold text-orange-600">Choix obligatoire</span>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {eventTypeCards.map(({ id, badge, title: cardTitle, subtitle, Icon }) => {
              const active = type === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectType(id)}
                  aria-pressed={active}
                  className={`group relative flex flex-col items-start rounded-2xl border-2 p-5 text-left transition-all ${
                    active
                      ? 'border-orange-500 bg-[#0D0D10] text-white shadow-lg'
                      : 'border-neutral-200 bg-neutral-50 text-neutral-900 hover:border-orange-400 hover:bg-white'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <div
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${
                        active
                          ? 'bg-orange-500 text-white'
                          : 'bg-neutral-950 text-orange-400 group-hover:bg-orange-500 group-hover:text-white'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    {active && (
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-orange-500 text-white">
                        <Check className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>

                  <span
                    className={`mt-4 text-[11px] font-extrabold tracking-wider ${
                      active ? 'text-orange-400' : 'text-orange-600'
                    }`}
                  >
                    {badge}
                  </span>
                  <span className="mt-0.5 font-display text-base font-extrabold">
                    {cardTitle}
                  </span>
                  <span
                    className={`mt-1.5 text-xs leading-relaxed ${
                      active ? 'text-neutral-300' : 'text-neutral-600'
                    }`}
                  >
                    {subtitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* MESSAGE SI AUCUN TYPE CHOISI */}
        {!type && (
          <div className="rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-5 py-8 text-center">
            <p className="text-sm font-semibold text-neutral-700">
              Cliquez sur l’une des 3 cartes ci-dessus (<strong>VOTE</strong>,{' '}
              <strong>TICKET</strong> ou <strong>CAGNOTTE</strong>) pour afficher le formulaire
              correspondant.
            </p>
          </div>
        )}

        {/* FORMULAIRE ADAPTÉ AU TYPE CHOISI */}
        {type && (
          <div className="space-y-6 border-t border-neutral-200 pt-6">
            <div className="flex items-center justify-between rounded-2xl bg-[#0D0D10] px-4 py-3 text-white">
              <span className="text-xs font-semibold text-neutral-300">
                Catégorie sélectionnée :{' '}
                <strong className="uppercase text-orange-400">
                  {type === 'vote'
                    ? 'VOTE · Concours de vote'
                    : type === 'ticket'
                      ? 'TICKET · Vente de tickets'
                      : 'CAGNOTTE · Cagnotte solidaire'}
                </strong>
              </span>
              <span className="font-mono text-[11px] text-neutral-400">type: &quot;{type}&quot;</span>
            </div>

            {/* Champs communs demandés pour chaque type : titre, date, ville, description */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="evt-title" className="block text-sm font-semibold text-neutral-800">
                  {type === 'vote'
                    ? 'Titre du concours de vote'
                    : type === 'ticket'
                      ? 'Titre de l’événement (Billetterie)'
                      : 'Titre de la cagnotte'}
                </label>
                <input
                  id="evt-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={
                    type === 'vote'
                      ? 'Exemple : Miss Kpalimé 2026'
                      : type === 'ticket'
                        ? 'Exemple : Concert Lomé Afrobeat Night'
                        : 'Exemple : Forage Solaire pour l’École'
                  }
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
                  Date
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
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Présentez votre événement, le lieu exact et les informations utiles pour le public..."
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 p-3.5 text-sm text-neutral-950 focus:border-orange-500 focus:outline-none"
                />
              </div>
            </div>

            {/* SPÉCIFIQUE VOTE */}
            {type === 'vote' && (
              <div className="space-y-5 border-t border-neutral-200 pt-6">
                <div>
                  <span className="block text-sm font-semibold text-neutral-900">
                    Prix du vote (FCFA)
                  </span>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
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
                    <input
                      type="number"
                      min={50}
                      step={50}
                      value={votePrice}
                      onChange={(e) => setVotePrice(Math.max(50, Number(e.target.value) || 100))}
                      aria-label="Prix personnalisé du vote"
                      className="h-[42px] w-28 rounded-full border border-neutral-300 px-4 font-mono text-sm font-bold tabular-nums focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-neutral-900">
                    Candidats avec photo et nom ({candidates.length})
                  </h3>

                  <div className="mt-3 grid grid-cols-1 gap-3 rounded-2xl bg-neutral-50 p-4 sm:grid-cols-12">
                    <div className="sm:col-span-2">
                      <label htmlFor="cand-num" className="block text-xs font-medium text-neutral-600">
                        N°
                      </label>
                      <input
                        id="cand-num"
                        type="text"
                        value={newCandNumber}
                        onChange={(e) => setNewCandNumber(e.target.value)}
                        placeholder="01"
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
                      <span className="block text-xs font-medium text-neutral-600">Photo</span>
                      <label
                        htmlFor="cand-photo-file"
                        className="mt-1 flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 text-xs font-semibold text-neutral-700 hover:border-orange-500"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        {newCandPhoto ? 'Photo prête' : 'Importer'}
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

                  {candidates.length === 0 ? (
                    <p className="mt-3 text-xs text-neutral-500">
                      Aucun candidat ajouté pour l’instant. Ajoutez au moins 1 candidat ci-dessus.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-neutral-100 rounded-2xl border border-neutral-200">
                      {candidates.map((cand, idx) => (
                        <li
                          key={`${cand.number}-${idx}`}
                          className="flex items-center justify-between gap-3 px-4 py-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {cand.photo ? (
                              <img
                                src={cand.photo}
                                alt={cand.name}
                                className="h-9 w-9 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange-100 font-mono text-xs font-bold text-orange-700">
                                #{cand.number}
                              </span>
                            )}
                            <div className="min-w-0">
                              <span className="block truncate text-sm font-semibold text-neutral-900">
                                {cand.name}
                              </span>
                              <span className="font-mono text-xs text-neutral-500">
                                Candidat N° {cand.number}
                              </span>
                            </div>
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

            {/* SPÉCIFIQUE TICKET */}
            {type === 'ticket' && (
              <div className="space-y-5 border-t border-neutral-200 pt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-neutral-900">
                    Prix du ticket & Quantité de tickets
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setTiers((prev) => [
                        ...prev,
                        {
                          name: 'Pass Groupe',
                          price: 15000,
                          totalSeats: 20,
                          description: 'Accès groupe',
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Ajouter un tarif
                  </button>
                </div>

                <div className="space-y-3">
                  {tiers.map((tier, idx) => (
                    <div
                      key={idx}
                      className="grid grid-cols-1 gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 sm:grid-cols-12"
                    >
                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-neutral-600">
                          Catégorie de ticket
                        </label>
                        <input
                          type="text"
                          required
                          value={tier.name}
                          onChange={(e) => handleTierChange(idx, 'name', e.target.value)}
                          className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm font-semibold"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <label className="block text-xs font-medium text-neutral-600">
                          Prix du ticket (FCFA)
                        </label>
                        <input
                          type="number"
                          required
                          min={500}
                          step={500}
                          value={tier.price}
                          onChange={(e) =>
                            handleTierChange(idx, 'price', Number(e.target.value) || 0)
                          }
                          className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-xs font-medium text-neutral-600">
                          Quantité de tickets
                        </label>
                        <input
                          type="number"
                          required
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

                {/* Aperçu génération QR Code */}
                <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-neutral-800 bg-[#0D0D10] p-5 text-white sm:flex-row">
                  <div className="space-y-1.5 text-center sm:text-left">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-400">
                      <QrCode className="h-4 w-4" />
                      Génération automatique de QR Code activée
                    </span>
                    <p className="text-sm font-semibold">
                      Chaque acheteur reçoit un billet unique avec QR Code
                    </p>
                    <p className="text-xs text-neutral-400">
                      Délivré instantanément après confirmation Flooz, TMoney ou Moov Money.
                    </p>
                  </div>
                  <div className="shrink-0">
                    <TicketQrCode value={sampleQrValue} size={96} />
                  </div>
                </div>
              </div>
            )}

            {/* SPÉCIFIQUE CAGNOTTE */}
            {type === 'cagnotte' && (
              <div className="space-y-4 border-t border-neutral-200 pt-6">
                <div>
                  <label
                    htmlFor="cagnotte-goal"
                    className="block text-sm font-semibold text-neutral-800"
                  >
                    Objectif de la cagnotte (FCFA)
                  </label>
                  <input
                    id="cagnotte-goal"
                    type="number"
                    required
                    min={1000}
                    step={5000}
                    value={goalAmount}
                    onChange={(e) => setGoalAmount(Number(e.target.value) || 0)}
                    className="mt-1.5 h-12 w-full rounded-xl border border-neutral-300 px-4 font-mono text-base font-bold text-neutral-950 tabular-nums focus:border-orange-500 focus:outline-none"
                  />
                  <p className="mt-1.5 text-xs text-neutral-500">
                    Objectif affiché au public :{' '}
                    <strong className="text-neutral-900">{formatFCFA(goalAmount)}</strong>
                  </p>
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
          </div>
        )}
      </form>
    </div>
  );
}
