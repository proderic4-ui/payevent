import { AdSlotConfig } from '../types/payevent';

interface AdBannerProps {
  position: 'haut' | 'milieu' | 'bas';
  ad?: AdSlotConfig;
  onAction?: () => void;
}

export function AdBanner({ position, ad, onAction }: AdBannerProps) {
  if (!ad || !ad.active) return null;

  return (
    <aside
      aria-label={`Espace publicitaire ${position}`}
      className="w-full rounded-2xl border border-dashed border-neutral-300 bg-neutral-50 px-4 py-3 sm:px-6 sm:py-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-500">
            <span className="font-mono font-semibold tracking-wider text-orange-600">
              ESPACE PUB
            </span>
            <span aria-hidden="true">·</span>
            <span>{ad.sizeLabel}</span>
          </div>
          <p className="mt-1 text-sm font-semibold text-neutral-900 sm:text-base">
            {ad.title}
          </p>
          <p className="text-xs text-neutral-600 sm:text-sm">{ad.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={onAction}
          className="shrink-0 self-start rounded-full border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:border-orange-500 hover:text-orange-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orange-500 sm:self-center whitespace-nowrap"
        >
          {ad.cta}
        </button>
      </div>
    </aside>
  );
}
