import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LanguageToggle } from '../components/LanguageToggle';
import { SavedTripsDrawer } from '../components/SavedTripsDrawer';
import { getDemoCards, getDemoTripForSlug } from '../data/demoLocale';
import { useI18n } from '../i18n/I18nProvider';
import { MESSAGES, type Messages } from '../i18n/messages';
import {
  generateTripPlanApi,
  isBackendConnected,
} from '../lib/amplifyClient';
import { calculateTripTotal, formatUsd } from '../lib/tripUtils';
import type { PaceOption } from '../types/trip';

const PREVIEW_SLUG = 'buenos-aires-invierno';
// Paradas del día 1 que se muestran en la vista previa (con su insignia).
const PREVIEW_STOP_INDEXES = [0, 2, 3];
const PREVIEW_BADGE_CLASSES = [
  'bg-cat-outdoor-bg text-cat-outdoor',
  'bg-cat-outdoor-bg text-cat-outdoor',
  'bg-cat-cafe-bg text-cat-cafe',
];

const LOADING_PCTS = [33, 66, 95];

// Textos "de fábrica" del buscador en todos los idiomas: si el usuario no los
// editó, se reemplazan al cambiar de idioma.
const DEFAULT_PROMPTS = new Set(
  Object.values(MESSAGES).flatMap((msgs) => [
    msgs.home.defaultPrompt,
    ...msgs.home.suggestions.map((item) => item.prompt),
  ]),
);

type Suggestion = Messages['home']['suggestions'][number];

export function HomePage() {
  const navigate = useNavigate();
  const { lang, m } = useI18n();
  const [prompt, setPrompt] = useState(m.home.defaultPrompt);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [daysCount, setDaysCount] = useState<number>(3);
  const [budgetUsd, setBudgetUsd] = useState<string>('320');
  const [pace, setPace] = useState<PaceOption>('equilibrado');

  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const backendConnected = isBackendConnected();
  const demoCards = getDemoCards(lang);
  const previewTrip = getDemoTripForSlug(PREVIEW_SLUG, lang)!;
  const previewDay = previewTrip.days[0];
  const previewBudgetLabel = `${formatUsd(calculateTripTotal(previewTrip))} / ${formatUsd(
    previewTrip.targetBudgetUsd,
  )}`;
  // "Mediados de Invierno (Julio) · 8°C–15°C · Anochece 18:05" → clima y luz
  const previewClimate = previewTrip.seasonContext.split(' · ').slice(1).join(' · ');

  useEffect(() => {
    setPrompt((current) => {
      if (!DEFAULT_PROMPTS.has(current)) return current;
      // Mantiene la sugerencia elegida, pero en el idioma nuevo.
      for (const msgs of Object.values(MESSAGES)) {
        const idx = msgs.home.suggestions.findIndex((item) => item.prompt === current);
        if (idx >= 0) return m.home.suggestions[idx].prompt;
      }
      return m.home.defaultPrompt;
    });
  }, [m]);

  useEffect(() => {
    if (!isGenerating) {
      setLoadingStepIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingStepIdx((idx) =>
        idx < LOADING_PCTS.length - 1 ? idx + 1 : idx,
      );
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  async function handleGenerate() {
    const trimmed = prompt.trim();
    if (trimmed.length < 5) {
      setErrorMsg(m.home.promptTooShort);
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const paceSuffix = pace === 'equilibrado' ? '' : m.paceSuffix(pace);
      const parsedBudget = Number(budgetUsd);
      const plan = await generateTripPlanApi({
        prompt: `${trimmed}${paceSuffix}`,
        daysCount: controlsOpen ? daysCount : undefined,
        budgetUsd:
          controlsOpen && Number.isFinite(parsedBudget) && parsedBudget > 0
            ? parsedBudget
            : undefined,
      });
      navigate(`/trip/${plan.slug}`, { state: { plan } });
    } catch (err) {
      const message = err instanceof Error ? err.message : m.home.genericError;
      setErrorMsg(message);
    } finally {
      setIsGenerating(false);
    }
  }

  function applySuggestion(item: Suggestion) {
    setPrompt(item.prompt);
    setDaysCount(item.days);
    setBudgetUsd(String(item.budget));
    setErrorMsg(null);
  }

  const currentLoading = {
    pct: LOADING_PCTS[loadingStepIdx],
    text: m.home.loadingSteps[loadingStepIdx],
  };

  return (
    <div id="top" className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      {/* Top Navigation */}
      <header className="w-full border-b border-light-outline-variant bg-light-surface">
        <div className="max-w-6xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
          <Link to="/" className="inline-flex items-center gap-gutter-sm text-light-on-surface">
            <span className="w-8 h-8 rounded-full bg-light-primary text-light-on-primary inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                explore
              </span>
            </span>
            <span className="font-title text-title-lg text-light-on-surface">TempoTrip</span>
          </Link>

          <nav className="flex items-center gap-gutter-md md:gap-gutter-lg" aria-label={m.home.mainNav}>
            <span
              className={`hidden sm:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm ${
                backendConnected
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {backendConnected ? m.home.backendOn : m.home.backendOff}
            </span>

            <a
              href="#demos"
              className="hidden sm:inline font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              {m.home.exploreDemos}
            </a>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:border-light-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                bookmark_border
              </span>
              <span className="font-label text-label-md">{m.home.myTrips}</span>
            </button>

            <LanguageToggle />
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-lg md:py-gutter-xl flex flex-col gap-section">
        {/* Modern Split Hero + Live Preview Bento */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          {/* Left 7 cols: Search & Controls */}
          <div className="lg:col-span-7 flex flex-col items-start text-left gap-gutter-lg anim-enter">
            <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container">
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                wb_twilight
              </span>
              <span className="font-label text-label-md">
                {m.home.heroChip}
              </span>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">
              {m.home.heroTitle}
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
              {m.home.heroText}
            </p>

            {/* Search Card */}
            <div className="w-full rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md">
              <label htmlFor="trip-prompt" className="sr-only">
                {m.home.promptLabel}
              </label>
              <textarea
                id="trip-prompt"
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                maxLength={600}
                disabled={isGenerating}
                className="w-full border-0 bg-transparent resize-none font-body text-body-lg text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 p-gutter-xs"
                placeholder={m.home.promptPlaceholder}
              />

              {/* Collapsible Optional Controls */}
              {controlsOpen && (
                <div className="pt-gutter-md border-t border-light-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      {m.home.durationLabel}
                    </span>
                    <div className="inline-flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setDaysCount((d) => Math.max(1, d - 1))}
                        aria-label={m.home.fewerDays}
                        className="w-8 h-8 rounded-full border border-light-outline-variant inline-flex items-center justify-center hover:border-light-primary"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {daysCount} {m.common.days(daysCount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDaysCount((d) => Math.min(7, d + 1))}
                        aria-label={m.home.moreDays}
                        className="w-8 h-8 rounded-full border border-light-outline-variant inline-flex items-center justify-center hover:border-light-primary"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          add
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <label
                      htmlFor="budget-input"
                      className="font-label text-label-md text-light-on-surface-variant"
                    >
                      {m.home.budgetLabel}
                    </label>
                    <div className="relative flex items-center">
                      <span className="font-mono text-mono-md text-light-on-surface-variant pl-gutter-sm">
                        $
                      </span>
                      <input
                        id="budget-input"
                        type="number"
                        value={budgetUsd}
                        onChange={(e) => setBudgetUsd(e.target.value)}
                        min={20}
                        max={10000}
                        step={20}
                        className="w-full rounded-md border border-light-outline-variant bg-light-surface-container-low font-mono text-mono-md text-light-on-surface py-gutter-xs px-gutter-sm tabular-nums focus:border-light-primary focus:ring-0"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      {m.home.paceLabel}
                    </span>
                    <div className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant">
                      {(['relajado', 'equilibrado', 'intenso'] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setPace(option)}
                          aria-pressed={pace === option}
                          className={`py-gutter-xs rounded-sm font-label text-label-sm capitalize ${
                            pace === option
                              ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {m.pace[option]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Card Footer Actions */}
              <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setControlsOpen((o) => !o)}
                  className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    tune
                  </span>
                  <span className="font-label text-label-md">
                    {m.home.adjustControls}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerate}
                  className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container disabled:opacity-60 transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    auto_awesome
                  </span>
                  <span className="font-label text-label-lg">
                    {isGenerating ? m.home.generating : m.home.generate}
                  </span>
                </button>
              </div>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                {m.home.suggestionsLabel}
              </span>
              {m.home.suggestions.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => applySuggestion(item)}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:border-light-primary hover:bg-light-surface-container-low transition-colors duration-state-change"
                >
                  <span className="font-label text-label-md">{item.label}</span>
                </button>
              ))}
            </div>

            {/* Error Feedback */}
            {errorMsg && (
              <div className="w-full rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-md">
                <div className="flex items-start gap-gutter-sm">
                  <span className="material-symbols-outlined text-[18px] mt-0.5" aria-hidden="true">
                    error_outline
                  </span>
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-body text-body-md">{errorMsg}</span>
                    {!backendConnected && (
                      <span className="font-body text-body-sm">
                        {m.home.demoHint(demoCards.length)}
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="font-label text-label-sm underline shrink-0"
                >
                  {m.common.close}
                </button>
              </div>
            )}

            {/* Step-by-Step Animated Loading State */}
            {isGenerating && (
              <div className="w-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md text-left flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-light-on-surface">
                    {m.home.loadingTitle}
                  </span>
                  <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                    {currentLoading.pct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full bg-light-primary rounded-full transition-all duration-surface-enter"
                    style={{ width: `${currentLoading.pct}%` }}
                  />
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant">
                  {currentLoading.text}
                </p>
              </div>
            )}
          </div>

          {/* Right 5 cols: Live Itinerary Preview Bento */}
          <div className="lg:col-span-5 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden shadow-sm flex flex-col anim-enter anim-delay-1 card-lift">
            <div className="relative h-48 w-full bg-gradient-to-br from-light-secondary-container via-light-surface-container to-light-surface-container-high">
              <img
                src={demoCards[0].imageUrl}
                alt={m.home.previewAlt}
                className="w-full h-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-light-inverse-surface via-light-inverse-surface/55 to-transparent" />
              <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md flex items-end justify-between text-light-on-primary">
                <div>
                  <span className="font-mono text-mono-sm text-light-on-primary">
                    {m.home.previewLabel}
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-primary">
                    {previewDay.themeTitle}
                  </h2>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-sm tabular-nums">
                  {previewBudgetLabel}
                </span>
              </div>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between text-light-on-surface-variant border-b border-light-outline-variant pb-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm">
                  <span className="material-symbols-outlined text-[15px] text-light-tertiary" aria-hidden="true">
                    ac_unit
                  </span>
                  <span>{previewClimate}</span>
                </span>
                <span className="font-label text-label-sm text-success">{m.home.withinBudget}</span>
              </div>

              {/* Mini Timeline Preview */}
              <div className="flex flex-col gap-gutter-sm">
                {PREVIEW_STOP_INDEXES.map((stopIdx, i) => {
                  const stop = previewDay.stops[stopIdx];
                  if (!stop) return null;
                  return (
                    <div
                      key={stop.id}
                      className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low"
                    >
                      <div className="flex items-center gap-gutter-sm min-w-0">
                        <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                          {stop.startTime}
                        </span>
                        <span className="font-label text-label-md text-light-on-surface truncate">
                          {stop.placeName}
                        </span>
                      </div>
                      <span
                        className={`px-gutter-xs py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${PREVIEW_BADGE_CLASSES[i]}`}
                      >
                        {m.home.previewBadges[i]}
                      </span>
                    </div>
                  );
                })}
              </div>

              <Link
                to={`/trip/${previewTrip.slug}`}
                className="w-full py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary text-center font-label text-label-md text-light-primary transition-colors duration-state-change"
              >
                {m.home.openFullTrip}
              </Link>
            </div>
          </div>
        </section>

        {/* Value Props Strip */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg pt-gutter-md border-t border-light-outline-variant">
          <div className="flex items-start gap-gutter-md p-gutter-md rounded-lg bg-light-surface-container-low">
            <span className="w-10 h-10 rounded-full bg-cat-outdoor-bg text-cat-outdoor inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                wb_sunny
              </span>
            </span>
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">
                {m.home.props[0].title}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {m.home.props[0].text}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-gutter-md p-gutter-md rounded-lg bg-light-surface-container-low">
            <span className="w-10 h-10 rounded-full bg-cat-culture-bg text-cat-culture inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                route
              </span>
            </span>
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">
                {m.home.props[1].title}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {m.home.props[1].text}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-gutter-md p-gutter-md rounded-lg bg-light-surface-container-low">
            <span className="w-10 h-10 rounded-full bg-success-container text-on-success-container inline-flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                savings
              </span>
            </span>
            <div>
              <h3 className="font-title text-title-md text-light-on-surface">
                {m.home.props[2].title}
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {m.home.props[2].text}
              </p>
            </div>
          </div>
        </section>

        {/* Demo Gallery */}
        <section id="demos" className="flex flex-col gap-gutter-lg">
          <div className="flex items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
            <div>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                {m.home.demosTitle}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {m.home.demosText}
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
              {m.home.demosCount(demoCards.length)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 items-stretch gap-gutter-lg">
            {demoCards.map((card) => (
              <Link
                key={card.slug}
                to={`/trip/${card.slug}`}
                className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col hover:border-light-primary transition-colors duration-state-change card-lift"
              >
                <div className="relative bg-gradient-to-br from-light-secondary-container via-light-surface-container to-light-surface-container-high">
                  <img
                    src={card.imageUrl}
                    alt={card.imageAlt}
                    loading="lazy"
                    className="w-full h-44 object-cover"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  <span
                    className={`absolute top-gutter-sm left-gutter-sm px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest font-label text-label-sm ${
                      card.badgeHighlight ? 'text-light-primary' : 'text-light-on-surface'
                    }`}
                  >
                    {card.badge}
                  </span>
                </div>
                <div className="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <div className="flex items-center justify-between gap-gutter-sm">
                      <h3 className="font-title text-title-lg text-light-on-surface">
                        {card.title}
                      </h3>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {card.budgetLabel}
                      </span>
                    </div>
                    <p className="font-body text-body-md text-light-on-surface-variant">
                      {card.summary}
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant">
                      {card.climateMeta}
                    </span>
                    <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-light-primary">
                      <span>{m.home.openRoute}</span>
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>

      <SavedTripsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
