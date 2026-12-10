import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { BudgetThermometer } from '../components/BudgetThermometer';
import { InteractiveMap } from '../components/InteractiveMap';
import { LanguageToggle } from '../components/LanguageToggle';
import { StopCard } from '../components/StopCard';
import { getDemoTripForSlug, localizeDemoTrip } from '../data/demoLocale';
import { useI18n } from '../i18n/I18nProvider';
import {
  getTripBySlugApi,
  isBackendConnected,
  saveTripApi,
} from '../lib/amplifyClient';
import { setActivePreviewTrip } from '../lib/tripStorage';
import {
  applyStopSwap,
  calculateDayTotal,
  calculateTripTotal,
  formatUsd,
  optimizePlanBudget,
  removeStopFromPlan,
  sanitizeDays,
} from '../lib/tripUtils';
import type { TripPlan } from '../types/trip';

interface LocationState {
  plan?: TripPlan;
}

export function TripWorkspacePage() {
  const { slug = 'preview' } = useParams<{ slug: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { lang, m } = useI18n();
  const statePlan = (location.state as LocationState | null)?.plan;

  const [originalPlan, setOriginalPlan] = useState<TripPlan | null>(null);
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeDay, setActiveDay] = useState(1);
  const [activeStopId, setActiveStopId] = useState('');
  const [mobileView, setMobileView] = useState<'timeline' | 'map'>('timeline');

  const [savedBannerUsd, setSavedBannerUsd] = useState<number>(0);
  const [shareStatus, setShareStatus] = useState<'idle' | 'saving' | 'copied'>('idle');
  const [shareError, setShareError] = useState<string | null>(null);
  const [shareNotice, setShareNotice] = useState<{
    url: string;
    copied: boolean;
    localOnly: boolean;
  } | null>(
    null,
  );

  // El plan en pantalla, para no recargar cuando solo cambia el slug tras guardar.
  const planRef = useRef<TripPlan | null>(null);
  planRef.current = plan;
  const shareTimerRef = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(shareTimerRef.current), []);

  // Las demos (y sus variantes) se re-traducen al cambiar de idioma sin perder
  // las ediciones; los viajes generados quedan en el idioma en que se crearon.
  useEffect(() => {
    setPlan((current) => (current ? localizeDemoTrip(current, lang) : current));
    setOriginalPlan((current) => (current ? localizeDemoTrip(current, lang) : current));
  }, [lang]);

  useEffect(() => {
    // Al guardar una variante se navega a su nuevo slug: el plan ya está cargado.
    if (planRef.current?.slug === slug) return;

    let cancelled = false;
    async function load() {
      setLoading(true);
      setShareError(null);
      setShareNotice(null);
      setSavedBannerUsd(0);

      let loaded: TripPlan | null = null;
      if (statePlan && statePlan.slug === slug) {
        loaded = statePlan;
      } else {
        loaded = await getTripBySlugApi(slug);
      }

      if (cancelled) return;
      if (loaded) {
        const cloned = structuredClone(loaded);
        cloned.days = sanitizeDays(cloned.days);
        cloned.packingTips = Array.isArray(cloned.packingTips) ? cloned.packingTips : [];
        if (cloned.days.length === 0) {
          setPlan(null);
          setOriginalPlan(null);
          setLoading(false);
          return;
        }
        cloned.estimatedTotalUsd = calculateTripTotal(cloned);
        setOriginalPlan(structuredClone(cloned));
        setPlan(cloned);
        setActivePreviewTrip(cloned);
        const firstDay = cloned.days[0];
        setActiveDay(firstDay?.dayNumber ?? 1);
        setActiveStopId(firstDay?.stops[0]?.id ?? '');
      } else {
        setPlan(null);
        setOriginalPlan(null);
      }
      setLoading(false);
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [slug, statePlan]);

  if (loading) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-gutter-lg">
        <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center flex flex-col gap-gutter-sm max-w-sm w-full">
          <span className="material-symbols-outlined text-[32px] text-light-primary mx-auto animate-pulse">
            explore
          </span>
          <p className="font-title text-title-lg text-light-on-surface">
            {m.trip.loadingTitle}
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            {m.trip.loadingText}
          </p>
        </div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="min-h-screen bg-light-surface flex items-center justify-center p-gutter-lg">
        <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center flex flex-col gap-gutter-md max-w-md w-full">
          <span className="material-symbols-outlined text-[36px] text-light-tertiary mx-auto">
            map
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            {m.trip.notFoundTitle}
          </h1>
          <p className="font-body text-body-md text-light-on-surface-variant">
            {m.trip.notFoundText} <code className="font-mono">{slug}</code>.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary font-label text-label-lg"
          >
            {m.trip.backToSearch}
          </Link>
        </div>
      </div>
    );
  }

  const currentDay =
    plan.days.find((d) => d.dayNumber === activeDay) ?? plan.days[0];
  const dayCost = currentDay ? calculateDayTotal(currentDay) : 0;
  const totalUsd = calculateTripTotal(plan);

  function handleSelectDay(dayNum: number) {
    setActiveDay(dayNum);
    const nextDay = plan?.days.find((d) => d.dayNumber === dayNum);
    setActiveStopId(nextDay?.stops[0]?.id ?? '');
  }

  function handleSwapStop(stopId: string) {
    if (!plan || !currentDay) return;
    const { plan: next, savedUsd } = applyStopSwap(plan, currentDay.dayNumber, stopId);
    setPlan(next);
    if (savedUsd > 0) {
      setSavedBannerUsd((prev) => +(prev + savedUsd).toFixed(2));
    }
  }

  function handleRemoveStop(stopId: string) {
    if (!plan || !currentDay) return;
    const next = removeStopFromPlan(plan, currentDay.dayNumber, stopId);
    setPlan(next);
    const updatedDay = next.days.find((d) => d.dayNumber === currentDay.dayNumber);
    if (activeStopId === stopId) {
      setActiveStopId(updatedDay?.stops[0]?.id ?? '');
    }
  }

  function handleOptimizeAll() {
    if (!plan) return;
    const { plan: optimized, savedUsd } = optimizePlanBudget(plan);
    setPlan(optimized);
    if (savedUsd > 0) {
      setSavedBannerUsd((prev) => +(prev + savedUsd).toFixed(2));
    }
  }

  function handleReset() {
    if (!originalPlan) return;
    const restored = structuredClone(originalPlan);
    setPlan(restored);
    setSavedBannerUsd(0);
    setActiveStopId(restored.days[0]?.stops[0]?.id ?? '');
    setActiveDay(restored.days[0]?.dayNumber ?? 1);
  }

  async function handleShareTrip() {
    if (!plan) return;
    setShareStatus('saving');
    setShareError(null);
    setShareNotice(null);
    try {
      const saved = await saveTripApi(plan);
      setPlan(saved);
      if (saved.slug !== slug) {
        // Variante editada: la URL actual debe apuntar al viaje recién guardado.
        planRef.current = saved;
        navigate(`/trip/${saved.slug}`, { replace: true, state: { plan: saved } });
      }
      const url = `${window.location.origin}/trip/${saved.slug}`;
      let copied = false;
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(url);
          copied = true;
        }
      } catch {
        // Sin permiso de portapapeles (o contexto no seguro): se muestra la URL.
      }
      setShareNotice({
        url,
        copied,
        localOnly: !isBackendConnected() && !getDemoTripForSlug(saved.slug),
      });
      setShareStatus('copied');
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = window.setTimeout(() => setShareStatus('idle'), 2500);
    } catch (err) {
      setShareStatus('idle');
      setShareError(
        err instanceof Error ? err.message : m.trip.saveError,
      );
    }
  }

  const shareLabel =
    shareStatus === 'saving'
      ? m.trip.saving
      : shareStatus === 'copied'
        ? isBackendConnected()
          ? m.trip.saved
          : m.trip.linkReady
        : m.trip.share;

  return (
    <div className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      {/* Sticky Top Bar (Responsive Desktop + Mobile) */}
      <header className="sticky top-0 z-30 w-full bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-[1280px] mx-auto px-gutter-md md:px-gutter-lg py-gutter-sm md:py-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-md">
            {/* Left: Back + Destination */}
            <div className="flex items-center gap-gutter-sm md:gap-gutter-md min-w-0">
              <Link
                to="/"
                aria-label={m.trip.backToSearch}
                className="w-8 h-8 md:w-9 md:h-9 rounded-full border border-light-outline-variant inline-flex items-center justify-center text-light-on-surface-variant hover:text-light-on-surface hover:border-light-primary transition-colors duration-state-change shrink-0"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_back
                </span>
              </Link>
              <div className="flex flex-col min-w-0">
                <div className="flex items-baseline gap-gutter-sm">
                  <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface truncate">
                    {plan.destination}
                  </h1>
                  <span className="hidden sm:inline font-body text-body-sm text-light-on-surface-variant shrink-0">
                    {plan.country} · {plan.days.length} {m.common.days(plan.days.length)}
                  </span>
                </div>
                <div className="inline-flex items-center gap-gutter-xs text-light-tertiary min-w-0">
                  <span className="material-symbols-outlined text-[14px] shrink-0" aria-hidden="true">
                    wb_twilight
                  </span>
                  <span className="font-mono text-mono-sm truncate">
                    {plan.seasonContext}
                  </span>
                </div>
              </div>
            </div>

            {/* Right: Desktop Budget Thermometer + Actions */}
            <div className="flex items-center gap-gutter-sm lg:gap-gutter-lg shrink-0">
              <div className="hidden lg:block">
                <BudgetThermometer
                  totalUsd={totalUsd}
                  targetUsd={plan.targetBudgetUsd}
                />
              </div>

              <div className="flex items-center gap-gutter-xs md:gap-gutter-sm">
                <button
                  type="button"
                  onClick={handleOptimizeAll}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm md:px-gutter-md py-gutter-xs md:py-gutter-sm rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[16px] md:text-[18px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-label text-label-md md:text-label-lg">
                    <span className="hidden sm:inline">{m.trip.optimize}</span>
                    <span className="sm:hidden">{m.trip.optimizeShort}</span>
                  </span>
                </button>

                <button
                  type="button"
                  disabled={shareStatus === 'saving'}
                  onClick={handleShareTrip}
                  aria-label={m.trip.shareAria}
                  className="inline-flex items-center justify-center gap-gutter-xs px-gutter-sm md:px-gutter-md py-gutter-xs md:py-gutter-sm rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:border-light-primary transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[16px] md:text-[18px]" aria-hidden="true">
                    share
                  </span>
                  <span className="hidden md:inline font-label text-label-lg">
                    {shareLabel}
                  </span>
                </button>

                <LanguageToggle />
              </div>
            </div>
          </div>

          {/* Mobile / Tablet Budget Thermometer */}
          <div className="lg:hidden">
            <BudgetThermometer
              totalUsd={totalUsd}
              targetUsd={plan.targetBudgetUsd}
              compact
            />
          </div>

          {/* Mobile View Tabs: Timeline / Mapa */}
          <div
            role="tablist"
            aria-label={m.trip.mobileViews}
            className="grid lg:hidden grid-cols-2 p-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'timeline'}
              onClick={() => setMobileView('timeline')}
              className={`inline-flex items-center justify-center gap-gutter-xs py-gutter-xs rounded-full font-label text-label-md ${
                mobileView === 'timeline'
                  ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                  : 'text-light-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                timeline
              </span>
              <span>{m.trip.timeline}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mobileView === 'map'}
              onClick={() => setMobileView('map')}
              className={`inline-flex items-center justify-center gap-gutter-xs py-gutter-xs rounded-full font-label text-label-md ${
                mobileView === 'map'
                  ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                  : 'text-light-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                map
              </span>
              <span>{m.trip.map}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main 60/40 Split Workspace */}
      <main className="flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-lg py-gutter-md md:py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
        {(shareError || shareNotice) && (
          <div className="lg:col-span-12 flex flex-col gap-gutter-sm" aria-live="polite">
            {shareError && (
              <div
                role="alert"
                className="rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-md"
              >
                {shareError}
              </div>
            )}
            {shareNotice && (
              <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
                    link
                  </span>
                  <span className="font-body text-body-md text-light-on-surface">
                    {shareNotice.copied ? m.trip.linkCopied : m.trip.copyLink}
                  </span>
                  <a
                    href={shareNotice.url}
                    className="font-mono text-mono-sm text-light-primary underline truncate"
                  >
                    {shareNotice.url}
                  </a>
                </div>
                <button
                  type="button"
                  onClick={() => setShareNotice(null)}
                  className="font-label text-label-md underline shrink-0"
                >
                  {m.common.close}
                </button>
              </div>
            )}
            {shareNotice?.localOnly && (
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {m.trip.localOnlyLink}
              </p>
            )}
          </div>
        )}

        {/* Left Column (60% -> 7 cols): Vertical Timeline */}
        <section
          className={`lg:col-span-7 flex-col gap-gutter-lg ${
            mobileView === 'timeline' ? 'flex' : 'hidden lg:flex'
          }`}
        >
          {savedBannerUsd > 0 && (
            <div className="rounded-lg bg-success-container text-on-success-container px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  check_circle
                </span>
                <span className="font-body text-body-md">
                  {m.trip.savedBanner(formatUsd(savedBannerUsd))}
                </span>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="font-label text-label-md underline shrink-0"
              >
                {m.trip.restoreOriginal}
              </button>
            </div>
          )}

          {/* Day Selector Tabs + Weather Summary */}
          <div className="flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div
                role="tablist"
                aria-label={m.trip.tripDays}
                className="inline-flex flex-wrap items-center gap-gutter-xs p-gutter-xs rounded-full bg-light-surface-container-low border border-light-outline-variant"
              >
                {plan.days.map((d) => {
                  const selected = d.dayNumber === currentDay.dayNumber;
                  return (
                    <button
                      key={d.dayNumber}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => handleSelectDay(d.dayNumber)}
                      className={`px-gutter-md py-gutter-xs rounded-full transition-colors duration-state-change font-label text-label-md md:text-label-lg ${
                        selected
                          ? 'bg-light-primary text-light-on-primary'
                          : 'text-light-on-surface-variant hover:text-light-on-surface'
                      }`}
                    >
                      {m.common.day} {d.dayNumber}
                    </button>
                  );
                })}
              </div>

              <span className="font-mono text-mono-md text-light-primary tabular-nums">
                {m.trip.dayCost(formatUsd(dayCost))}
              </span>
            </div>

            <div className="pt-gutter-xs">
              <h2 className="font-body text-title-lg md:text-headline-md text-light-on-surface">
                {currentDay.themeTitle}
              </h2>
              {currentDay.weatherNote && (
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {currentDay.weatherNote}
                </p>
              )}
            </div>

            {/* Daylight & Packing Bento Strip */}
            {plan.packingTips.length > 0 && (
              <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-light-on-surface">
                    <span className="material-symbols-outlined text-[15px] text-warning" aria-hidden="true">
                      luggage
                    </span>
                    <span>{m.trip.packing}</span>
                  </span>
                  <span className="font-body text-body-sm text-light-on-surface-variant">
                    {plan.packingTips.join(' · ')}
                  </span>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-cat-outdoor-bg text-cat-outdoor font-label text-label-sm">
                  {m.trip.localCurrency(plan.currencyCode)}
                </span>
              </div>
            )}
          </div>

          {/* Vertical Timeline */}
          <div className="flex flex-col">
            {currentDay.stops.length === 0 ? (
              <div className="rounded-lg border border-light-outline-variant p-gutter-lg text-center flex flex-col gap-gutter-sm">
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {m.trip.emptyDay}
                </p>
                {originalPlan && (
                  <button
                    type="button"
                    onClick={handleReset}
                    className="font-label text-label-md text-light-primary underline"
                  >
                    {m.trip.restoreTrip}
                  </button>
                )}
              </div>
            ) : (
              currentDay.stops.map((stop, idx) => (
                <StopCard
                  key={stop.id}
                  stop={stop}
                  index={idx}
                  isActive={stop.id === activeStopId}
                  onFocus={setActiveStopId}
                  onSwap={handleSwapStop}
                  onRemove={handleRemoveStop}
                />
              ))
            )}
          </div>
        </section>

        {/* Right Column (40% -> 5 cols): Synchronized Interactive Map */}
        <aside
          className={`lg:col-span-5 lg:sticky lg:top-[104px] ${
            mobileView === 'map' ? 'block' : 'hidden lg:block'
          }`}
        >
          <InteractiveMap
            destination={plan.destination}
            dayNumber={currentDay.dayNumber}
            stops={currentDay.stops}
            activeStopId={activeStopId}
            onSelectStop={setActiveStopId}
            heightClass="h-[420px] lg:h-[540px]"
          />
        </aside>
      </main>
    </div>
  );
}
