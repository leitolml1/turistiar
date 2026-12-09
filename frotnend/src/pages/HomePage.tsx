import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SavedTripsDrawer } from '../components/SavedTripsDrawer';
import { DEMO_CARDS } from '../data/demos';
import {
  generateTripPlanApi,
  isBackendConnected,
} from '../lib/amplifyClient';
import type { PaceOption } from '../types/trip';

const SUGGESTIONS = [
  {
    label: 'Buenos Aires · Invierno · $320',
    prompt:
      'Quiero viajar a Buenos Aires a mediados de invierno por 3 días con $320 USD',
    days: 3,
    budget: 320,
  },
  {
    label: 'Kioto · Primavera · $500',
    prompt: '4 días en Kioto en primavera con presupuesto de $500 USD',
    days: 4,
    budget: 500,
  },
  {
    label: 'Roma · Verano · $600',
    prompt:
      '3 días en Roma en verano con $600 USD evitando el calor del mediodía',
    days: 3,
    budget: 600,
  },
];

const LOADING_STEPS = [
  { pct: 33, text: 'Analizando clima estacional y horas de luz...' },
  { pct: 66, text: 'Agrupando barrios sin desvíos...' },
  { pct: 95, text: 'Ajustando paradas y alternativas a tu presupuesto...' },
];

export function HomePage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState(
    'Quiero viajar a Buenos Aires a mediados de invierno por 3 días con $320 USD',
  );
  const [controlsOpen, setControlsOpen] = useState(false);
  const [daysCount, setDaysCount] = useState<number>(3);
  const [budgetUsd, setBudgetUsd] = useState<string>('320');
  const [pace, setPace] = useState<PaceOption>('equilibrado');

  const [isGenerating, setIsGenerating] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const backendConnected = isBackendConnected();

  useEffect(() => {
    if (!isGenerating) {
      setLoadingStepIdx(0);
      return;
    }
    const timer = window.setInterval(() => {
      setLoadingStepIdx((idx) =>
        idx < LOADING_STEPS.length - 1 ? idx + 1 : idx,
      );
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  async function handleGenerate() {
    const trimmed = prompt.trim();
    if (trimmed.length < 5) {
      setErrorMsg('Describe tu viaje con al menos 5 caracteres.');
      return;
    }

    setErrorMsg(null);
    setIsGenerating(true);

    try {
      const paceSuffix =
        pace === 'equilibrado' ? '' : ` (ritmo ${pace})`;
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
      const message =
        err instanceof Error
          ? err.message
          : 'Ocurrió un error al generar tu itinerario.';
      setErrorMsg(message);
    } finally {
      setIsGenerating(false);
    }
  }

  function applySuggestion(item: (typeof SUGGESTIONS)[number]) {
    setPrompt(item.prompt);
    setDaysCount(item.days);
    setBudgetUsd(String(item.budget));
    setErrorMsg(null);
  }

  const currentLoading = LOADING_STEPS[loadingStepIdx];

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

          <nav className="flex items-center gap-gutter-md md:gap-gutter-lg" aria-label="Navegación principal">
            <span
              className={`hidden sm:inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full font-mono text-mono-sm ${
                backendConnected
                  ? 'bg-success-container text-on-success-container'
                  : 'bg-warning-container text-on-warning-container'
              }`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-current" />
              {backendConnected ? 'AWS Amplify conectado' : 'Modo demo local'}
            </span>

            <a
              href="#demos"
              className="hidden sm:inline font-label text-label-lg text-light-on-surface-variant hover:text-light-on-surface transition-colors duration-state-change"
            >
              Explorar demos
            </a>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface hover:border-light-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                bookmark_border
              </span>
              <span className="font-label text-label-md">Mis viajes</span>
            </button>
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
                Itinerarios por luz solar, clima y presupuesto
              </span>
            </div>

            <h1 className="font-display text-display-lg-mobile md:text-display-lg text-light-on-surface">
              Viajes con ritmo propio, pensados para cada estación.
            </h1>

            <p className="font-body text-body-lg text-light-on-surface-variant max-w-prose">
              Escribe a dónde quieres ir, en qué época y con qué presupuesto. Generamos una línea de tiempo horaria sin desvíos ni sorpresas.
            </p>

            {/* Search Card */}
            <div className="w-full rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md shadow-sm flex flex-col gap-gutter-md">
              <label htmlFor="trip-prompt" className="sr-only">
                Describe tu viaje
              </label>
              <textarea
                id="trip-prompt"
                rows={2}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                maxLength={600}
                disabled={isGenerating}
                className="w-full border-0 bg-transparent resize-none font-body text-body-lg text-light-on-surface placeholder:text-light-on-surface-variant focus:ring-0 p-gutter-xs"
                placeholder="Ej. Quiero viajar a Buenos Aires por mediados de invierno con $320 USD..."
              />

              {/* Collapsible Optional Controls */}
              {controlsOpen && (
                <div className="pt-gutter-md border-t border-light-outline-variant grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                  <div className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-md text-light-on-surface-variant">
                      Duración (1–7 días)
                    </span>
                    <div className="inline-flex items-center gap-gutter-sm">
                      <button
                        type="button"
                        onClick={() => setDaysCount((d) => Math.max(1, d - 1))}
                        aria-label="Menos días"
                        className="w-8 h-8 rounded-full border border-light-outline-variant inline-flex items-center justify-center hover:border-light-primary"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          remove
                        </span>
                      </button>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        {daysCount} {daysCount === 1 ? 'día' : 'días'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDaysCount((d) => Math.min(7, d + 1))}
                        aria-label="Más días"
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
                      Presupuesto (USD)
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
                      Ritmo
                    </span>
                    <div className="grid grid-cols-3 gap-gutter-xs p-gutter-xs rounded-md bg-light-surface-container-low border border-light-outline-variant">
                      {(['relajado', 'equilibrado', 'intenso'] as const).map((option) => (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setPace(option)}
                          className={`py-gutter-xs rounded-sm font-label text-label-sm capitalize ${
                            pace === option
                              ? 'bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {option}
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
                    Ajustar días, presupuesto y ritmo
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
                    {isGenerating ? 'Generando...' : 'Generar Itinerario'}
                  </span>
                </button>
              </div>
            </div>

            {/* Quick Suggestion Chips */}
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="font-body text-body-sm text-light-on-surface-variant">
                Sugerencias:
              </span>
              {SUGGESTIONS.map((item) => (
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
                        Mientras tanto puedes abrir cualquiera de las 3 rutas interactivas de demostración abajo.
                      </span>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  className="font-label text-label-sm underline shrink-0"
                >
                  Cerrar
                </button>
              </div>
            )}

            {/* Step-by-Step Animated Loading State */}
            {isGenerating && (
              <div className="w-full rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-md text-left flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-light-on-surface">
                    Diseñando tu ruta inteligente...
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
            <div className="relative h-48 w-full">
              <img
                src={DEMO_CARDS[0].imageUrl}
                alt="Vista previa de Buenos Aires en invierno"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-light-inverse-surface via-light-inverse-surface/55 to-transparent" />
              <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md flex items-end justify-between text-light-on-primary">
                <div>
                  <span className="font-mono text-mono-sm text-light-on-primary">
                    VISTA PREVIA · DÍA 1
                  </span>
                  <h2 className="font-headline text-headline-md text-light-on-primary">
                    Recoleta &amp; Palermo
                  </h2>
                </div>
                <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-surface-container-lowest text-light-on-surface font-mono text-mono-sm tabular-nums">
                  $292 / $320
                </span>
              </div>
            </div>

            <div className="p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between text-light-on-surface-variant border-b border-light-outline-variant pb-gutter-sm">
                <span className="inline-flex items-center gap-gutter-xs font-mono text-mono-sm">
                  <span className="material-symbols-outlined text-[15px] text-light-tertiary" aria-hidden="true">
                    ac_unit
                  </span>
                  <span>8°C–15°C · Anochece 18:05</span>
                </span>
                <span className="font-label text-label-sm text-success">EN PRESUPUESTO</span>
              </div>

              {/* Mini Timeline Preview */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      10:00
                    </span>
                    <span className="font-label text-label-md text-light-on-surface">
                      Cementerio de la Recoleta
                    </span>
                  </div>
                  <span className="px-gutter-xs py-gutter-xs rounded-full bg-cat-outdoor-bg text-cat-outdoor font-label text-label-sm">
                    ☀️ Sol
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      14:15
                    </span>
                    <span className="font-label text-label-md text-light-on-surface">
                      Jardín Japonés &amp; Rosedal
                    </span>
                  </div>
                  <span className="px-gutter-xs py-gutter-xs rounded-full bg-cat-outdoor-bg text-cat-outdoor font-label text-label-sm">
                    ☀️ 14°C
                  </span>
                </div>
                <div className="flex items-center justify-between gap-gutter-sm p-gutter-sm rounded-md bg-light-surface-container-low">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-mono text-mono-sm text-light-primary tabular-nums">
                      16:45
                    </span>
                    <span className="font-label text-label-md text-light-on-surface">
                      El Ateneo Grand Splendid
                    </span>
                  </div>
                  <span className="px-gutter-xs py-gutter-xs rounded-full bg-cat-cafe-bg text-cat-cafe font-label text-label-sm">
                    ☕ Refugio
                  </span>
                </div>
              </div>

              <Link
                to="/trip/buenos-aires-invierno"
                className="w-full py-gutter-sm rounded-full bg-light-surface-container-low border border-light-outline-variant hover:border-light-primary text-center font-label text-label-md text-light-primary transition-colors duration-state-change"
              >
                Abrir itinerario interactivo completo →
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
                Horario solar inteligente
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Actividades al aire libre en horas de luz y cafés o museos al caer la tarde.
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
                Barrios sin desvíos
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Agrupación geográfica con tiempos reales a pie o en transporte entre cada parada.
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
                Ajuste de presupuesto en 1 clic
              </h3>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Intercambia paradas costosas por alternativas locales cercanas al instante.
              </p>
            </div>
          </div>
        </section>

        {/* Demo Gallery */}
        <section id="demos" className="flex flex-col gap-gutter-lg">
          <div className="flex items-end justify-between gap-gutter-md border-b border-light-outline-variant pb-gutter-md">
            <div>
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">
                Itinerarios de demostración
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                Explora rutas completas con coordenadas reales, tiempos de traslado y alternativas de presupuesto.
              </p>
            </div>
            <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
              3 RUTAS LISTAS
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 items-stretch gap-gutter-lg">
            {DEMO_CARDS.map((card) => (
              <Link
                key={card.slug}
                to={`/trip/${card.slug}`}
                className="h-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col hover:border-light-primary transition-colors duration-state-change card-lift"
              >
                <div className="relative">
                  <img
                    src={card.imageUrl}
                    alt={card.imageAlt}
                    className="w-full h-44 object-cover"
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
                      <span>Abrir ruta</span>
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
