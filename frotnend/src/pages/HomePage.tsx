import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LanguageToggle } from '../components/LanguageToggle';
import { Reveal } from '../components/Reveal';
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
const SEASON_INTERVAL_MS = 2600;

const PROP_ICONS = [
  { icon: 'wb_sunny', className: 'bg-cat-outdoor-bg text-cat-outdoor' },
  { icon: 'route', className: 'bg-cat-culture-bg text-cat-culture' },
  { icon: 'savings', className: 'bg-accent-soft text-on-accent-soft' },
];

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
  const [seasonIdx, setSeasonIdx] = useState(0);

  const backendConnected = isBackendConnected();
  const demoCards = getDemoCards(lang);
  const previewTrip = getDemoTripForSlug(PREVIEW_SLUG, lang)!;
  const previewDay = previewTrip.days[0];
  const previewBudgetLabel = `${formatUsd(calculateTripTotal(previewTrip))} / ${formatUsd(
    previewTrip.targetBudgetUsd,
  )} USD`;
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

  // Recorre las estaciones del título una vez y se queda en la última.
  const lastSeasonIdx = m.home.heroSeasons.length - 1;
  useEffect(() => {
    if (seasonIdx >= lastSeasonIdx) return;
    const timer = window.setTimeout(() => setSeasonIdx((idx) => idx + 1), SEASON_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [seasonIdx, lastSeasonIdx]);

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

  const season = m.home.heroSeasons[Math.min(seasonIdx, lastSeasonIdx)];
  const previewBudgetPct = Math.min(
    100,
    Math.round((calculateTripTotal(previewTrip) / previewTrip.targetBudgetUsd) * 100),
  );

  const currentLoading = {
    pct: LOADING_PCTS[loadingStepIdx],
    text: m.home.loadingSteps[loadingStepIdx],
  };

  return (
    <div id="top" className="bg-light-surface text-light-on-surface font-body min-h-screen flex flex-col">
      {/* ── Hero oscuro con foto ─────────────────────────────────────────── */}
      <section className="hero-backdrop relative text-on-ink overflow-hidden">
        <div className="dot-texture absolute inset-0 pointer-events-none" aria-hidden="true" />

        <header className="relative z-10 w-full border-b border-white/10">
          <div className="max-w-6xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
            <Link to="/" className="inline-flex items-center gap-gutter-sm">
              <span className="w-9 h-9 rounded-full bg-accent text-white inline-flex items-center justify-center shadow-card">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  explore
                </span>
              </span>
              <span className="font-title text-title-lg text-on-ink tracking-tight">TempoTrip</span>
            </Link>

            <nav className="flex items-center gap-gutter-sm md:gap-gutter-lg" aria-label={m.home.mainNav}>
              <span
                className={`hidden md:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm border ${
                  backendConnected
                    ? 'border-[#4ADE80]/30 bg-[#4ADE80]/10 text-[#BBF7D0]'
                    : 'border-[#FBBF24]/30 bg-[#FBBF24]/10 text-[#FDE68A]'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-current" />
                {backendConnected ? m.home.backendOn : m.home.backendOff}
              </span>

              <a
                href="#demos"
                className="hidden sm:inline font-label text-label-lg text-on-ink-muted hover:text-on-ink transition-colors duration-state-change"
              >
                {m.home.exploreDemos}
              </a>

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-white/10 border border-white/15 text-on-ink hover:bg-white/15 transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  bookmark_border
                </span>
                <span className="font-label text-label-md">{m.home.myTrips}</span>
              </button>

              <LanguageToggle tone="dark" />
            </nav>
          </div>
        </header>

        <div className="relative z-10 max-w-6xl mx-auto px-gutter-md md:px-gutter-lg pt-gutter-xl md:pt-[72px] pb-gutter-xl md:pb-[64px] grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          {/* Izquierda: buscador */}
          <div className="lg:col-span-7 flex flex-col items-start text-left gap-gutter-lg">
            <div className="anim-enter inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-white/10 border border-white/15 text-on-ink">
              <span className="material-symbols-outlined text-[15px] text-[#F4B48F]" aria-hidden="true">
                wb_twilight
              </span>
              <span className="font-label text-label-md">{m.home.heroChip}</span>
            </div>

            <h1 className="anim-enter anim-delay-1 font-display text-[40px] leading-[44px] md:text-[64px] md:leading-[66px] tracking-[-0.5px] text-on-ink">
              <span className="sr-only">{m.home.heroTitle}</span>
              <span aria-hidden="true">
                {m.home.heroTitleLead}
                <span className="relative block w-fit whitespace-nowrap">
                  <span key={`${lang}-${seasonIdx}`} className="season-word inline-block italic text-[#F4B48F]">
                    {season}
                  </span>
                  <span
                    key={`line-${lang}-${seasonIdx}`}
                    className="season-underline absolute left-0 right-[0.4em] -bottom-1 h-[3px] rounded-full bg-gradient-to-r from-accent to-[#F4B48F]"
                  />
                </span>
              </span>
            </h1>

            <p className="anim-enter anim-delay-2 font-body text-body-lg text-on-ink-muted max-w-prose">
              {m.home.heroText}
            </p>

            {/* Tarjeta de búsqueda */}
            <div className="anim-enter anim-delay-3 w-full rounded-xl bg-light-surface-container-lowest text-light-on-surface p-gutter-md shadow-elevated flex flex-col gap-gutter-md transition-shadow duration-state-change focus-within:shadow-[0_0_0_4px_rgba(196,96,47,0.35),0_30px_60px_-24px_rgba(0,0,0,0.55)]">
              <label htmlFor="trip-prompt" className="sr-only">
                {m.home.promptLabel}
              </label>
              <div className="flex items-start gap-gutter-sm">
                <span className="material-symbols-outlined text-[22px] text-accent mt-[6px] shrink-0" aria-hidden="true">
                  travel_explore
                </span>
                <textarea
                  id="trip-prompt"
                  rows={2}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  maxLength={600}
                  disabled={isGenerating}
                  className="w-full min-h-[84px] sm:min-h-0 border-0 bg-transparent resize-none font-body text-body-lg text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 p-gutter-xs"
                  placeholder={m.home.promptPlaceholder}
                />
              </div>

              {/* Controles opcionales */}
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
                      <span className="font-mono text-mono-md text-light-on-surface-variant pl-gutter-sm pr-gutter-xs">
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
                              ? 'bg-light-primary text-light-on-primary'
                              : 'text-light-on-surface-variant hover:text-light-on-surface'
                          }`}
                        >
                          {m.pace[option]}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Acciones */}
              <div className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => setControlsOpen((o) => !o)}
                  aria-expanded={controlsOpen}
                  className="inline-flex items-center gap-gutter-xs text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    tune
                  </span>
                  <span className="font-label text-label-md">{m.home.adjustControls}</span>
                  <span
                    className={`material-symbols-outlined text-[18px] transition-transform duration-state-change ${
                      controlsOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  >
                    expand_more
                  </span>
                </button>

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleGenerate}
                  className="btn-shimmer inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-[10px] rounded-full bg-accent text-white shadow-card hover:bg-accent-hover hover:-translate-y-px active:translate-y-0 disabled:opacity-60 transition duration-state-change"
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

            {/* Sugerencias */}
            <div className="anim-enter anim-delay-4 flex flex-wrap items-center gap-gutter-sm">
              <span className="font-body text-body-sm text-on-ink-muted">
                {m.home.suggestionsLabel}
              </span>
              {m.home.suggestions.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => applySuggestion(item)}
                  className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-white/10 border border-white/15 text-on-ink hover:bg-white/20 transition-colors duration-state-change"
                >
                  <span className="font-label text-label-md">{item.label}</span>
                </button>
              ))}
            </div>

            {/* Error */}
            {errorMsg && (
              <div
                role="alert"
                className="w-full rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-md"
              >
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

            {/* Carga paso a paso */}
            {isGenerating && (
              <div
                aria-live="polite"
                className="w-full rounded-lg bg-white/10 border border-white/15 p-gutter-md text-left flex flex-col gap-gutter-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-on-ink">{m.home.loadingTitle}</span>
                  <span className="font-mono text-mono-sm text-[#F4B48F] tabular-nums">
                    {currentLoading.pct}%
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-accent rounded-full transition-all duration-surface-enter"
                    style={{ width: `${currentLoading.pct}%` }}
                  />
                </div>
                <p className="font-body text-body-md text-on-ink-muted">{currentLoading.text}</p>
              </div>
            )}
          </div>

          {/* Derecha: vista previa */}
          <div className="lg:col-span-5 anim-enter anim-delay-3">
            <div className="anim-float rounded-xl bg-light-surface-container-lowest text-light-on-surface overflow-hidden shadow-elevated flex flex-col">
              <div className="relative h-52 w-full bg-gradient-to-br from-light-secondary-container via-light-surface-container to-light-surface-container-high">
                <img
                  src={demoCards[0].imageUrl}
                  alt={m.home.previewAlt}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/50 to-transparent" />
                <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md flex items-end justify-between gap-gutter-sm">
                  <div>
                    <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm text-on-ink-muted">
                      <span className="relative inline-flex w-2 h-2" aria-hidden="true">
                        <span className="absolute inset-0 rounded-full bg-[#4ADE80] animate-ping opacity-75 motion-reduce:animate-none" />
                        <span className="relative w-2 h-2 rounded-full bg-[#4ADE80]" />
                      </span>
                      {m.home.previewLabel}
                    </span>
                    <h2 className="font-headline text-[28px] leading-[32px] text-on-ink">
                      {previewDay.themeTitle}
                    </h2>
                  </div>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-sm tabular-nums shrink-0">
                    {previewBudgetLabel}
                  </span>
                </div>
              </div>

              <div className="p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex items-center justify-between text-light-on-surface-variant border-b border-light-outline-variant pb-gutter-sm">
                  <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm">
                    <span className="material-symbols-outlined text-[15px] text-accent" aria-hidden="true">
                      ac_unit
                    </span>
                    <span>{previewClimate}</span>
                  </span>
                  <span className="inline-flex items-center gap-gutter-xs font-label text-label-sm text-success">
                    <span className="w-1.5 h-1.5 rounded-full bg-current" />
                    {m.home.withinBudget}
                  </span>
                </div>

                <div className="h-1.5 w-full rounded-full bg-light-surface-container overflow-hidden" aria-hidden="true">
                  <div
                    className="anim-grow-x h-full rounded-full bg-gradient-to-r from-success to-[#4ADE80]"
                    style={{ width: `${previewBudgetPct}%` }}
                  />
                </div>

                <ol className="relative flex flex-col gap-gutter-sm">
                  <span
                    className="absolute left-[27px] top-3 bottom-3 w-px bg-light-outline-variant"
                    aria-hidden="true"
                  />
                  {PREVIEW_STOP_INDEXES.map((stopIdx, i) => {
                    const stop = previewDay.stops[stopIdx];
                    if (!stop) return null;
                    return (
                      <li
                        key={stop.id}
                        className="anim-stop relative flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low"
                        style={{ animationDelay: `${700 + i * 220}ms` }}
                      >
                        <div className="flex items-center gap-gutter-sm min-w-0">
                          <span className="font-mono text-mono-sm text-light-primary tabular-nums w-[38px] shrink-0">
                            {stop.startTime}
                          </span>
                          <span className="font-label text-label-md text-light-on-surface truncate">
                            {stop.placeName}
                          </span>
                        </div>
                        <span
                          className={`px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm shrink-0 ${PREVIEW_BADGE_CLASSES[i]}`}
                        >
                          {m.home.previewBadges[i]}
                        </span>
                      </li>
                    );
                  })}
                </ol>

                <Link
                  to={`/trip/${previewTrip.slug}`}
                  className="w-full py-gutter-sm rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container text-center font-label text-label-md transition-colors duration-state-change"
                >
                  {m.home.openFullTrip}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Franja de datos */}
        <div className="relative z-10 border-t border-white/10 bg-ink/40">
          <dl className="anim-enter anim-delay-5 max-w-6xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-md grid grid-cols-3 gap-gutter-md">
            {m.home.heroStats.map((stat) => (
              <div key={stat.label} className="flex flex-col sm:flex-row sm:items-baseline gap-x-gutter-sm">
                <dt className="sr-only">{stat.label}</dt>
                <dd className="font-headline text-[26px] leading-[30px] text-on-ink">{stat.value}</dd>
                <dd className="font-body text-body-sm text-on-ink-muted">{stat.label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <main className="flex-1 w-full max-w-6xl mx-auto px-gutter-md md:px-gutter-lg py-section md:py-[72px] flex flex-col gap-[72px]">
        {/* Por qué TempoTrip */}
        <section className="flex flex-col gap-gutter-lg">
          <Reveal className="flex flex-col gap-gutter-xs max-w-2xl">
            <span className="font-mono text-mono-sm text-accent tracking-widest">{m.home.propsEyebrow}</span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
              {m.home.propsTitle}
            </h2>
          </Reveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
            {m.home.props.map((prop, i) => (
              <Reveal key={prop.title} delay={i * 120} className="h-full">
                <div className="group relative h-full overflow-hidden rounded-lg bg-light-surface-container-lowest shadow-card p-gutter-lg flex flex-col gap-gutter-md card-lift">
                  <span
                    className="absolute right-gutter-md top-gutter-sm font-display text-[64px] leading-none text-light-surface-container-high/70 select-none transition-colors duration-500 group-hover:text-accent-soft"
                    aria-hidden="true"
                  >
                    0{i + 1}
                  </span>
                  <span
                    className={`relative w-11 h-11 rounded-full inline-flex items-center justify-center transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6 ${PROP_ICONS[i].className}`}
                  >
                    <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                      {PROP_ICONS[i].icon}
                    </span>
                  </span>
                  <div className="relative flex flex-col gap-gutter-xs">
                    <h3 className="font-title text-title-lg text-light-on-surface">{prop.title}</h3>
                    <p className="font-body text-body-md text-light-on-surface-variant">{prop.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* Demos */}
        <section id="demos" className="flex flex-col gap-gutter-lg scroll-mt-gutter-lg">
          <Reveal className="flex items-end justify-between gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs max-w-2xl">
              <span className="font-mono text-mono-sm text-accent tracking-widest">
                {m.home.demosCount(demoCards.length)}
              </span>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                {m.home.demosTitle}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">{m.home.demosText}</p>
            </div>
          </Reveal>

          <div className="grid grid-cols-1 md:grid-cols-3 items-stretch gap-gutter-lg">
            {demoCards.map((card, i) => (
              <Reveal key={card.slug} delay={i * 140} className="h-full">
                <Link
                  to={`/trip/${card.slug}`}
                  className="group h-full rounded-lg bg-light-surface-container-lowest shadow-card overflow-hidden flex flex-col card-lift"
                >
                  <div className="relative h-56 overflow-hidden bg-gradient-to-br from-light-secondary-container via-light-surface-container to-light-surface-container-high">
                    <img
                      src={card.imageUrl}
                      alt={card.imageAlt}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-ink/20 to-transparent" />
                    <span
                      className={`absolute top-gutter-sm left-gutter-sm px-gutter-sm py-gutter-xs rounded-full font-label text-label-sm ${
                        card.badgeHighlight
                          ? 'bg-accent text-white'
                          : 'bg-light-surface-container-lowest text-light-on-surface'
                      }`}
                    >
                      {card.badge}
                    </span>
                    <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md flex items-end justify-between gap-gutter-sm">
                      <h3 className="font-headline text-[26px] leading-[30px] text-on-ink">{card.title}</h3>
                      <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-md tabular-nums shrink-0">
                        {card.budgetLabel}
                      </span>
                    </div>
                  </div>
                  <div className="p-gutter-lg flex-1 flex flex-col justify-between gap-gutter-md">
                    <p className="font-body text-body-md text-light-on-surface-variant">{card.summary}</p>
                    <div className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant">
                      <span className="font-mono text-mono-sm text-light-on-surface-variant">
                        {card.climateMeta}
                      </span>
                      <span className="inline-flex items-center gap-gutter-xs font-label text-label-md text-accent">
                        <span>{m.home.openRoute}</span>
                        <span
                          className="material-symbols-outlined text-[16px] transition-transform duration-state-change group-hover:translate-x-1"
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      </span>
                    </div>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-ink text-on-ink-muted">
        <div className="max-w-6xl mx-auto px-gutter-md md:px-gutter-lg py-gutter-xl flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <span className="w-8 h-8 rounded-full bg-accent text-white inline-flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                explore
              </span>
            </span>
            <div className="flex flex-col">
              <span className="font-title text-title-md text-on-ink">TempoTrip</span>
              <span className="font-body text-body-sm">{m.home.footerTagline}</span>
            </div>
          </div>
          <div className="flex flex-col md:items-end gap-gutter-xs font-body text-body-sm">
            <span>{m.home.footerTech}</span>
            <span>{m.home.footerCredits}</span>
          </div>
        </div>
      </footer>

      <SavedTripsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </div>
  );
}
