import { useI18n } from '../i18n/I18nProvider';
import {
  formatUsd,
  getCategoryMeta,
  getSuitabilityMeta,
  getTransitMeta,
} from '../lib/tripUtils';
import type { TripStop } from '../types/trip';

interface StopCardProps {
  stop: TripStop;
  index: number;
  isActive: boolean;
  onFocus: (stopId: string) => void;
  onSwap: (stopId: string) => void;
  onRemove: (stopId: string) => void;
}

export function StopCard({
  stop,
  index,
  isActive,
  onFocus,
  onSwap,
  onRemove,
}: StopCardProps) {
  const { lang, m } = useI18n();
  const cat = getCategoryMeta(stop.category, lang);
  const weather = getSuitabilityMeta(stop.weatherSuitability, lang);
  const transit = stop.transitFromPrevious;
  const transitMeta = transit ? getTransitMeta(transit.mode, lang) : null;

  return (
    <div className="anim-stop">
      {transit && transitMeta && (
        <div className="flex items-center gap-gutter-md pl-gutter-md md:pl-[78px] py-gutter-sm">
          <div className="w-[2px] h-6 bg-light-surface-container-highest" />
          <span className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container font-mono text-mono-sm text-light-on-surface-variant">
            <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
              {transitMeta.icon}
            </span>
            <span>
              {m.stop.transit(transit.durationMinutes, transitMeta.label)}
              {transit.estimatedCostUsd > 0
                ? ` · ${formatUsd(transit.estimatedCostUsd)} USD`
                : ''}
            </span>
          </span>
        </div>
      )}

      <div className="flex items-start gap-gutter-sm md:gap-gutter-md">
        <div className="hidden md:flex w-[68px] pt-gutter-md flex-col items-end shrink-0">
          <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
            {stop.startTime}
          </span>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {stop.endTime}
          </span>
        </div>

        <div className="hidden md:block pt-[22px] shrink-0">
          <span
            className={`w-7 h-7 rounded-full ${
              isActive ? 'bg-accent ring-4 ring-accent-soft' : 'bg-light-primary'
            } text-light-on-primary font-mono text-mono-sm inline-flex items-center justify-center transition-colors duration-state-change`}
          >
            {index + 1}
          </span>
        </div>

        <article
          onMouseEnter={() => onFocus(stop.id)}
          onClick={() => onFocus(stop.id)}
          className={`flex-1 rounded-lg bg-light-surface-container-lowest border-l-4 ${cat.accentClass} shadow-card ${
            isActive ? 'ring-2 ring-light-primary/70' : ''
          } p-gutter-md md:p-gutter-lg flex flex-col gap-gutter-sm cursor-pointer transition-shadow duration-state-change card-lift`}
        >
          <div className="flex md:hidden items-center justify-between">
            <span className="font-mono text-mono-sm text-light-primary tabular-nums">
              {stop.startTime} – {stop.endTime}
            </span>
            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
              {formatUsd(stop.estimatedCostUsd)} USD
            </span>
          </div>

          <header className="flex items-start justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs min-w-0">
              <div className="flex flex-wrap items-center gap-gutter-xs">
                <span
                  className={`px-gutter-sm py-gutter-xs rounded-full ${cat.bgClass} ${cat.textClass} font-label text-label-sm`}
                >
                  {cat.label}
                </span>
                <span
                  className={`inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${weather.badgeClass} font-label text-label-sm`}
                >
                  <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                    {weather.icon}
                  </span>
                  <span>{weather.label}</span>
                </span>
              </div>

              <h3 className="font-title text-title-lg text-light-on-surface">
                {stop.placeName}
              </h3>
              {stop.neighborhood && (
                <span className="font-body text-body-sm text-light-on-surface-variant">
                  {stop.neighborhood}
                </span>
              )}
            </div>

            <div className="flex items-center gap-gutter-sm shrink-0">
              {stop.imageUrl && (
                <img
                  src={stop.imageUrl}
                  alt={stop.placeName}
                  loading="lazy"
                  className="w-16 h-16 rounded-md object-cover shadow-card hidden sm:block"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              )}
              <span className="hidden md:inline font-mono text-mono-md text-light-on-surface tabular-nums">
                {formatUsd(stop.estimatedCostUsd)} USD
              </span>
            </div>
          </header>

          {stop.description && (
            <p className="font-body text-body-md text-light-on-surface-variant">
              {stop.description}
            </p>
          )}

          <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-light-outline-variant">
            {stop.budgetAlternative && !stop.swapped ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSwap(stop.id);
                }}
                className="inline-flex items-center gap-gutter-xs text-light-primary hover:underline font-label text-label-md text-left"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  swap_horiz
                </span>
                <span>
                  {m.stop.swapFor(
                    stop.budgetAlternative.name.split('(')[0].trim(),
                    `${formatUsd(stop.budgetAlternative.estimatedCostUsd)} USD`,
                  )}
                </span>
              </button>
            ) : (
              <span className="font-label text-label-sm text-light-on-surface-variant">
                {stop.swapped ? m.stop.swapped : m.stop.baseFare}
              </span>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onRemove(stop.id);
              }}
              aria-label={m.stop.remove}
              className="text-light-on-surface-variant hover:text-light-error transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                delete
              </span>
            </button>
          </footer>
        </article>
      </div>
    </div>
  );
}
