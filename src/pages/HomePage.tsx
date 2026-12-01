import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  HeartHandshake,
  MapPin,
  Plus,
  Search,
  Ticket,
  Vote,
} from 'lucide-react';
import { AdSlotConfig, EventType, PageId, PayEventItem } from '../types/payevent';
import { formatCompactNumber, formatFCFA } from '../services/payeventService';
import { AdBanner } from '../components/AdBanner';

interface HomePageProps {
  events: PayEventItem[];
  ads: AdSlotConfig[];
  onNavigate: (page: PageId) => void;
  onOpenEvent: (event: PayEventItem) => void;
}

export function HomePage({ events, ads, onNavigate, onOpenEvent }: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | EventType>('all');

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return events.filter((evt) => {
      const matchesType = typeFilter === 'all' || evt.type === typeFilter;
      if (!matchesType) return false;
      if (!q) return true;
      return (
        evt.title.toLowerCase().includes(q) ||
        evt.city.toLowerCase().includes(q) ||
        evt.description.toLowerCase().includes(q) ||
        evt.promoterName.toLowerCase().includes(q)
      );
    });
  }, [events, searchQuery, typeFilter]);

  const getEventMetricText = (evt: PayEventItem): string => {
    if (evt.type === 'vote') {
      const totalVotes = (evt.candidates || []).reduce((sum, c) => sum + c.votes, 0);
      return `${formatCompactNumber(totalVotes)} votes · ${formatFCFA(evt.votePrice || 100)} / vote`;
    }
    if (evt.type === 'cagnotte') {
      const pct = Math.min(
        100,
        Math.round(((evt.collectedAmount || 0) / (evt.goalAmount || 1)) * 100)
      );
      return `${formatFCFA(evt.collectedAmount || 0)} collectés (${pct}%)`;
    }
    const minPrice = Math.min(...(evt.ticketTiers || [{ price: 2000 }]).map((t) => t.price));
    const totalSold = (evt.ticketTiers || []).reduce((sum, t) => sum + t.soldSeats, 0);
    return `À partir de ${formatFCFA(minPrice)} · ${totalSold} vendus`;
  };

  const getTypeLabel = (type: EventType) => {
    if (type === 'vote') return 'Concours & Vote';
    if (type === 'cagnotte') return 'Cagnotte Solidaire';
    return 'Billetterie';
  };

  return (
    <div className="space-y-8 pb-10">
      {/* Hero Noir & Orange style FastPays */}
      <section className="overflow-hidden rounded-3xl bg-[#0D0D10] px-5 py-8 text-white sm:px-8 sm:py-10 lg:px-10 lg:py-12">
        <div className="mx-auto max-w-4xl">
          <p className="text-xs font-semibold tracking-wide text-orange-400 sm:text-sm">
            Afrique de l’Ouest · Paiement instantané Flooz, TMoney & Moov Money
          </p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white [text-wrap:balance] sm:text-4xl lg:text-5xl">
            Votes, cagnottes et tickets en un seul clic.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            Soutenez vos talents locaux, contribuez aux projets communautaires et réservez vos
            places de concerts avec paiement Mobile Money sécurisé.
          </p>

          {/* Barre de recherche */}
          <div className="mt-6">
            <label htmlFor="home-search" className="sr-only">
              Rechercher un événement ou une ville
            </label>
            <div className="relative flex items-center">
              <Search className="pointer-events-none absolute left-4 h-5 w-5 text-neutral-400" />
              <input
                id="home-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Rechercher un événement, une ville (Lomé, Kpalimé, Kara)..."
                className="h-13 w-full rounded-full border border-neutral-700 bg-neutral-900 pr-4 pl-12 text-sm text-white placeholder:text-neutral-400 focus:border-orange-500 focus:outline-none sm:text-base"
              />
            </div>
          </div>

          {/* 3 Gros Boutons d'action */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => onNavigate('vote')}
              className="group flex min-h-[56px] items-center justify-between rounded-full bg-orange-500 px-6 py-3.5 text-left font-display text-base font-bold text-white transition-transform hover:bg-orange-600 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400"
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Vote className="h-5 w-5 shrink-0" />
                VOTER
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('cagnotte')}
              className="group flex min-h-[56px] items-center justify-between rounded-full border border-neutral-700 bg-neutral-900 px-6 py-3.5 text-left font-display text-base font-bold text-white transition-colors hover:border-orange-500 hover:bg-neutral-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400"
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <HeartHandshake className="h-5 w-5 shrink-0 text-orange-400" />
                CAGNOTTE
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-orange-400 transition-transform group-hover:translate-x-0.5" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('ticket')}
              className="group flex min-h-[56px] items-center justify-between rounded-full border border-neutral-700 bg-neutral-900 px-6 py-3.5 text-left font-display text-base font-bold text-white transition-colors hover:border-orange-500 hover:bg-neutral-800 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-400"
            >
              <span className="flex items-center gap-3 whitespace-nowrap">
                <Ticket className="h-5 w-5 shrink-0 text-orange-400" />
                ACHETER TICKET
              </span>
              <ArrowRight className="h-5 w-5 shrink-0 text-orange-400 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Emplacement PUB Haut */}
      <AdBanner
        position="haut"
        ad={ads.find((a) => a.position === 'haut')}
        onAction={() => onNavigate('create')}
      />

      {/* Liste des événements populaires */}
      <section aria-labelledby="popular-events-heading">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2
              id="popular-events-heading"
              className="font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl"
            >
              Événements populaires
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Découvrez les concours, cagnottes et concerts ouverts en ce moment.
            </p>
          </div>

          {/* Filtres interactifs */}
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-full bg-neutral-100 p-1"
            role="tablist"
            aria-label="Filtrer par catégorie"
          >
            {(
              [
                { id: 'all', label: 'Tous' },
                { id: 'vote', label: 'Votes' },
                { id: 'cagnotte', label: 'Cagnottes' },
                { id: 'ticket', label: 'Tickets' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={typeFilter === tab.id}
                onClick={() => setTypeFilter(tab.id)}
                className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  typeFilter === tab.id
                    ? 'bg-neutral-950 text-white'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {events.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
            <p className="text-base font-semibold text-neutral-900 sm:text-lg">
              Aucun événement pour le moment. Soyez le premier à créer votre événement.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="mt-5 inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full bg-orange-500 px-8 py-3.5 font-display text-base font-bold text-white transition-colors hover:bg-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500"
            >
              <Plus className="h-5 w-5" />
              Créer mon événement gratuit
            </button>
          </div>
        ) : filteredEvents.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50 px-6 py-12 text-center">
            <p className="text-base font-semibold text-neutral-900">
              Aucun événement trouvé pour « {searchQuery} »
            </p>
            <p className="mt-1 text-sm text-neutral-600">
              Essayez une autre ville ou réinitialisez les filtres.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setTypeFilter('all');
              }}
              className="mt-4 rounded-full bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600"
            >
              Afficher tous les événements
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEvents.map((evt) => (
              <article
                key={evt.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-neutral-200 bg-white transition-colors hover:border-orange-400"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
                  <img
                    src={evt.coverImage}
                    alt={evt.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    {/* Métadonnées propres sans pilules */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-neutral-500">
                      <span className="font-semibold text-orange-600">
                        {getTypeLabel(evt.type)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-neutral-400" />
                        {evt.city}
                      </span>
                    </div>

                    <h3 className="mt-2 font-display text-lg font-bold text-neutral-950">
                      {evt.title}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-sm text-neutral-600">
                      {evt.description}
                    </p>
                  </div>

                  <div className="mt-5 border-t border-neutral-100 pt-4">
                    <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                      <span className="inline-flex items-center gap-1 truncate">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                        <span className="truncate">{evt.date}</span>
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-neutral-900 tabular-nums">
                        {getEventMetricText(evt)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenEvent(evt)}
                        className="shrink-0 rounded-full bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 whitespace-nowrap"
                      >
                        {evt.type === 'vote'
                          ? 'Voter'
                          : evt.type === 'cagnotte'
                            ? 'Donner'
                            : 'Billets'}
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Emplacement PUB Milieu */}
      <AdBanner
        position="milieu"
        ad={ads.find((a) => a.position === 'milieu')}
        onAction={() => onNavigate('auth')}
      />

      {/* Section Promoteur */}
      <section className="rounded-3xl border border-neutral-200 bg-neutral-50 p-6 sm:p-8 lg:flex lg:items-center lg:justify-between lg:gap-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold tracking-wide text-orange-600">
            Espace Promoteur PayEvent
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-neutral-950 sm:text-3xl">
            Organisez votre événement et suivez vos gains en direct.
          </h2>
          <p className="mt-2 text-sm text-neutral-600 sm:text-base">
            Créez un concours de beauté, une cagnotte solidaire ou une billetterie avec QR Code en
            quelques minutes. Retraits rapides vers Flooz, TMoney et Moov Money.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3 lg:mt-0 lg:shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-orange-500 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-orange-600 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            Créer un événement
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-neutral-300 bg-white px-6 py-2.5 text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-900 whitespace-nowrap"
          >
            Voir le Dashboard
          </button>
        </div>
      </section>

      {/* Emplacement PUB Bas */}
      <AdBanner
        position="bas"
        ad={ads.find((a) => a.position === 'bas')}
        onAction={() => onNavigate('dashboard')}
      />
    </div>
  );
}
