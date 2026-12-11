import type { Category, PaceOption, Suitability, TransitMode } from '../types/trip';

export type Lang = 'es' | 'en';
export const LANGS: readonly Lang[] = ['es', 'en'];

const LANG_STORAGE_KEY = 'tempotrip_lang_v1';

const es = {
  meta: {
    title: 'TempoTrip — Planificador Inteligente de Viajes',
    description:
      'Genera itinerarios de viaje con IA: horarios por luz solar, clima, presupuesto y mapa sincronizado.',
  },
  common: {
    close: 'Cerrar',
    day: 'Día',
    days: (n: number): string => (n === 1 ? 'día' : 'días'),
    language: 'Idioma',
  },
  categories: {
    CULTURE: 'Cultura',
    FOOD: 'Gastronomía',
    OUTDOOR: 'Aire libre',
    NIGHTLIFE: 'Nocturno',
    CAFE_BREAK: 'Café notable',
    INDOOR: 'Interior',
    SHOPPING: 'Compras',
    RELAX: 'Relax',
    fallback: 'Actividad',
  } satisfies Record<Category | 'fallback', string>,
  suitability: {
    SUNLIGHT_OPTIMAL: 'Aprovecha luz solar',
    INDOOR_SHELTER: 'Refugio interior',
    INDOOR_COZY: 'Refugio interior',
    EVENING_ATMOSPHERE: 'Ambiente nocturno',
    WEATHER_SENSITIVE: 'Depende del clima',
    ANY_WEATHER: 'Todo clima',
    ALL_WEATHER: 'Todo clima',
  } satisfies Record<Suitability, string>,
  transit: {
    WALK: 'caminando',
    TRANSIT: 'transporte público',
    SUBWAY: 'transporte público',
    TAXI: 'taxi',
    DRIVE: 'auto',
    fallback: 'traslado',
  } satisfies Record<TransitMode | 'fallback', string>,
  pace: {
    relajado: 'relajado',
    equilibrado: 'equilibrado',
    intenso: 'intenso',
  } satisfies Record<PaceOption, string>,
  paceSuffix: (pace: PaceOption) => ` (ritmo ${pace})`,
  home: {
    backendOn: 'AWS Amplify conectado',
    backendOff: 'Modo demo local',
    mainNav: 'Navegación principal',
    exploreDemos: 'Explorar demos',
    myTrips: 'Mis viajes',
    heroChip: 'Itinerarios por luz solar, clima y presupuesto',
    heroTitle: 'Viajes con ritmo propio, pensados para cada estación.',
    heroTitleLead: 'Viajes con ritmo propio, pensados para',
    // Rota por las estaciones y termina en la última (frase completa).
    heroSeasons: ['el invierno.', 'la primavera.', 'el verano.', 'el otoño.', 'cada estación.'],
    heroText:
      'Escribe a dónde quieres ir, en qué época y con qué presupuesto. Generamos una línea de tiempo horaria sin desvíos ni sorpresas.',
    promptLabel: 'Describe tu viaje',
    promptPlaceholder:
      'Ej. Quiero viajar a Buenos Aires por mediados de invierno con $320 USD...',
    defaultPrompt:
      'Quiero viajar a Buenos Aires a mediados de invierno por 3 días con $320 USD',
    durationLabel: 'Duración (1–7 días)',
    fewerDays: 'Menos días',
    moreDays: 'Más días',
    budgetLabel: 'Presupuesto (USD)',
    paceLabel: 'Ritmo',
    adjustControls: 'Ajustar días, presupuesto y ritmo',
    generate: 'Generar Itinerario',
    generating: 'Generando...',
    suggestionsLabel: 'Sugerencias:',
    suggestions: [
      {
        label: 'Buenos Aires · Invierno · $320 USD',
        prompt: 'Quiero viajar a Buenos Aires a mediados de invierno por 3 días con $320 USD',
        days: 3,
        budget: 320,
      },
      {
        label: 'Kioto · Primavera · $500 USD',
        prompt: '4 días en Kioto en primavera con presupuesto de $500 USD',
        days: 4,
        budget: 500,
      },
      {
        label: 'Roma · Verano · $600 USD',
        prompt: '3 días en Roma en verano con $600 USD evitando el calor del mediodía',
        days: 3,
        budget: 600,
      },
    ],
    promptTooShort: 'Describe tu viaje con al menos 5 caracteres.',
    genericError: 'Ocurrió un error al generar tu itinerario.',
    demoHint: (n: number) =>
      `Mientras tanto puedes abrir cualquiera de las ${n} rutas interactivas de demostración abajo.`,
    loadingTitle: 'Diseñando tu ruta inteligente...',
    loadingSteps: [
      'Analizando clima estacional y horas de luz...',
      'Agrupando barrios sin desvíos...',
      'Ajustando paradas y alternativas a tu presupuesto...',
    ],
    previewAlt: 'Vista previa de Buenos Aires en invierno',
    previewLabel: 'VISTA PREVIA · DÍA 1',
    withinBudget: 'EN PRESUPUESTO',
    previewBadges: ['☀️ Sol', '☀️ 14°C', '☕ Refugio'],
    openFullTrip: 'Abrir itinerario interactivo completo →',
    heroStats: [
      { value: '1–7', label: 'días por itinerario' },
      { value: 'USD', label: 'presupuesto en vivo' },
      { value: 'IA', label: 'con Amazon Bedrock' },
    ],
    propsEyebrow: 'POR QUÉ TEMPOTRIP',
    propsTitle: 'Un plan que entiende la ciudad, el clima y tu bolsillo',
    footerTagline: 'Itinerarios por luz solar, clima y presupuesto.',
    footerTech: 'Hecho con AWS Amplify Gen 2 y Amazon Bedrock.',
    footerCredits: 'Fotos de demos: Wikimedia Commons (CC BY-SA).',
    props: [
      {
        title: 'Horario solar inteligente',
        text: 'Actividades al aire libre en horas de luz y cafés o museos al caer la tarde.',
      },
      {
        title: 'Barrios sin desvíos',
        text: 'Agrupación geográfica con tiempos reales a pie o en transporte entre cada parada.',
      },
      {
        title: 'Ajuste de presupuesto en 1 clic',
        text: 'Intercambia paradas costosas por alternativas locales cercanas al instante.',
      },
    ],
    demosTitle: 'Itinerarios de demostración',
    demosText:
      'Explora rutas completas con coordenadas reales, tiempos de traslado y alternativas de presupuesto.',
    demosCount: (n: number) => `${n} RUTAS LISTAS`,
    openRoute: 'Abrir ruta',
  },
  trip: {
    loadingTitle: 'Cargando itinerario...',
    loadingText: 'Preparando paradas, horarios y mapa sincronizado.',
    notFoundTitle: 'Itinerario no encontrado',
    notFoundText: 'No encontramos un viaje guardado con el identificador',
    backToSearch: 'Volver al buscador',
    optimize: 'Optimizar Presupuesto',
    optimizeShort: 'Optimizar',
    share: 'Compartir Itinerario',
    shareAria: 'Compartir itinerario',
    saving: 'Guardando...',
    saved: 'Guardado ✓',
    linkReady: 'Enlace listo ✓',
    saveError: 'No se pudo guardar el itinerario.',
    mobileViews: 'Vista móvil',
    timeline: 'Timeline',
    map: 'Mapa',
    linkCopied: 'Enlace copiado:',
    copyLink: 'Copia este enlace:',
    localOnlyLink: 'Modo demo: el enlace solo abre este viaje en este navegador.',
    savedBanner: (amount: string) =>
      `Ahorraste ${amount} USD cambiando paradas por alternativas económicas cercanas.`,
    restoreOriginal: 'Restaurar original',
    tripDays: 'Días del itinerario',
    dayCost: (amount: string) => `Día: ${amount} USD`,
    packing: 'Equipaje:',
    localCurrency: (code: string) => `Precios en USD · Moneda local: ${code}`,
    emptyDay: 'No quedan paradas en este día.',
    restoreTrip: 'Restaurar itinerario original',
  },
  stop: {
    swapFor: (name: string, cost: string) => `Cambiar por ${name} (${cost})`,
    swapped: '✓ Opción económica aplicada',
    baseFare: 'Tarifa base',
    remove: 'Eliminar parada',
    transit: (minutes: number, mode: string) => `${minutes} min ${mode}`,
  },
  drawer: {
    title: 'Mis viajes',
    cloud: 'Sincronizado con AWS DynamoDB',
    local: 'Historial local (conecta amplify_outputs.json para nube)',
    closePanel: 'Cerrar panel',
    loading: 'Cargando itinerarios...',
    loadError: 'No se pudieron cargar los viajes.',
    emptyTitle: 'Aún no tienes viajes guardados',
    emptyText:
      'Genera un itinerario con IA o abre una demo y presiona “Compartir Itinerario” para guardarlo.',
    sourceCloud: 'Nube',
    sourceLocal: 'Local',
  },
  budget: {
    live: 'PRESUPUESTO EN VIVO',
  },
  map: {
    title: 'Mapa sincronizado',
    header: (day: number, stops: number) =>
      `DÍA ${day} · ${stops} ${stops === 1 ? 'PARADA' : 'PARADAS'}`,
    aria: (destination: string) => `Mapa interactivo de ${destination}`,
    projection: 'PROYECCIÓN GEOGRÁFICA',
    pin: (n: number, name: string) => `Parada ${n}: ${name}`,
    zoomIn: 'Acercar mapa',
    zoomOut: 'Alejar mapa',
    recenter: 'Centrar ruta',
  },
  api: {
    missingOutputs:
      'Falta amplify_outputs.json en la raíz del proyecto. Ejecuta `npx ampx sandbox` para conectar el backend AWS.',
    generateFailed: 'No se pudo generar el itinerario.',
    emptyResponse: 'El servidor devolvió una respuesta vacía.',
    invalidResponse: 'La IA devolvió un itinerario incompleto. Intenta de nuevo.',
    saveFailed: 'Error al guardar el itinerario en DynamoDB.',
  },
};

export type Messages = typeof es;

const en: Messages = {
  meta: {
    title: 'TempoTrip — Smart Travel Planner',
    description:
      'Generate AI travel itineraries: schedules by daylight, weather, budget and a synced map.',
  },
  common: {
    close: 'Close',
    day: 'Day',
    days: (n: number) => (n === 1 ? 'day' : 'days'),
    language: 'Language',
  },
  categories: {
    CULTURE: 'Culture',
    FOOD: 'Food',
    OUTDOOR: 'Outdoors',
    NIGHTLIFE: 'Nightlife',
    CAFE_BREAK: 'Classic café',
    INDOOR: 'Indoors',
    SHOPPING: 'Shopping',
    RELAX: 'Relax',
    fallback: 'Activity',
  },
  suitability: {
    SUNLIGHT_OPTIMAL: 'Best in daylight',
    INDOOR_SHELTER: 'Indoor shelter',
    INDOOR_COZY: 'Indoor shelter',
    EVENING_ATMOSPHERE: 'Evening vibe',
    WEATHER_SENSITIVE: 'Weather dependent',
    ANY_WEATHER: 'Any weather',
    ALL_WEATHER: 'Any weather',
  },
  transit: {
    WALK: 'walking',
    TRANSIT: 'public transport',
    SUBWAY: 'public transport',
    TAXI: 'taxi',
    DRIVE: 'car',
    fallback: 'transfer',
  },
  pace: {
    relajado: 'relaxed',
    equilibrado: 'balanced',
    intenso: 'intense',
  },
  paceSuffix: (pace: PaceOption) =>
    ` (${pace === 'relajado' ? 'relaxed' : pace === 'intenso' ? 'intense' : 'balanced'} pace)`,
  home: {
    backendOn: 'AWS Amplify connected',
    backendOff: 'Local demo mode',
    mainNav: 'Main navigation',
    exploreDemos: 'Explore demos',
    myTrips: 'My trips',
    heroChip: 'Itineraries by daylight, weather and budget',
    heroTitle: 'Trips at your own pace, designed for every season.',
    heroTitleLead: 'Trips at your own pace, designed for',
    heroSeasons: ['winter.', 'spring.', 'summer.', 'autumn.', 'every season.'],
    heroText:
      'Tell us where you want to go, when, and on what budget. We build an hour-by-hour timeline with no detours or surprises.',
    promptLabel: 'Describe your trip',
    promptPlaceholder: 'E.g. I want to visit Buenos Aires in mid-winter with $320 USD...',
    defaultPrompt: 'I want to visit Buenos Aires in mid-winter for 3 days with $320 USD',
    durationLabel: 'Duration (1–7 days)',
    fewerDays: 'Fewer days',
    moreDays: 'More days',
    budgetLabel: 'Budget (USD)',
    paceLabel: 'Pace',
    adjustControls: 'Adjust days, budget and pace',
    generate: 'Generate Itinerary',
    generating: 'Generating...',
    suggestionsLabel: 'Suggestions:',
    suggestions: [
      {
        label: 'Buenos Aires · Winter · $320 USD',
        prompt: 'I want to visit Buenos Aires in mid-winter for 3 days with $320 USD',
        days: 3,
        budget: 320,
      },
      {
        label: 'Kyoto · Spring · $500 USD',
        prompt: '4 days in Kyoto in spring with a $500 USD budget',
        days: 4,
        budget: 500,
      },
      {
        label: 'Rome · Summer · $600 USD',
        prompt: '3 days in Rome in summer with $600 USD, avoiding the midday heat',
        days: 3,
        budget: 600,
      },
    ],
    promptTooShort: 'Describe your trip in at least 5 characters.',
    genericError: 'Something went wrong while generating your itinerary.',
    demoHint: (n: number) =>
      `Meanwhile you can open any of the ${n} interactive demo routes below.`,
    loadingTitle: 'Designing your smart route...',
    loadingSteps: [
      'Analyzing seasonal weather and daylight hours...',
      'Grouping neighborhoods with no detours...',
      'Fitting stops and alternatives to your budget...',
    ],
    previewAlt: 'Preview of Buenos Aires in winter',
    previewLabel: 'PREVIEW · DAY 1',
    withinBudget: 'WITHIN BUDGET',
    previewBadges: ['☀️ Sunny', '☀️ 14°C', '☕ Shelter'],
    openFullTrip: 'Open the full interactive itinerary →',
    heroStats: [
      { value: '1–7', label: 'days per itinerary' },
      { value: 'USD', label: 'live budget' },
      { value: 'AI', label: 'powered by Amazon Bedrock' },
    ],
    propsEyebrow: 'WHY TEMPOTRIP',
    propsTitle: 'A plan that understands the city, the weather and your wallet',
    footerTagline: 'Itineraries by daylight, weather and budget.',
    footerTech: 'Built with AWS Amplify Gen 2 and Amazon Bedrock.',
    footerCredits: 'Demo photos: Wikimedia Commons (CC BY-SA).',
    props: [
      {
        title: 'Smart daylight scheduling',
        text: 'Outdoor activities while the sun is up, cafés and museums as evening falls.',
      },
      {
        title: 'Neighborhoods, no detours',
        text: 'Stops grouped by area with real walking or transit times between each one.',
      },
      {
        title: 'One-click budget fit',
        text: 'Swap pricey stops for nearby local alternatives instantly.',
      },
    ],
    demosTitle: 'Demo itineraries',
    demosText:
      'Explore complete routes with real coordinates, transfer times and budget alternatives.',
    demosCount: (n: number) => `${n} ROUTES READY`,
    openRoute: 'Open route',
  },
  trip: {
    loadingTitle: 'Loading itinerary...',
    loadingText: 'Preparing stops, schedules and the synced map.',
    notFoundTitle: 'Itinerary not found',
    notFoundText: "We couldn't find a saved trip with the identifier",
    backToSearch: 'Back to search',
    optimize: 'Optimize Budget',
    optimizeShort: 'Optimize',
    share: 'Share Itinerary',
    shareAria: 'Share itinerary',
    saving: 'Saving...',
    saved: 'Saved ✓',
    linkReady: 'Link ready ✓',
    saveError: "The itinerary couldn't be saved.",
    mobileViews: 'Mobile view',
    timeline: 'Timeline',
    map: 'Map',
    linkCopied: 'Link copied:',
    copyLink: 'Copy this link:',
    localOnlyLink: 'Demo mode: this link only opens the trip in this browser.',
    savedBanner: (amount: string) =>
      `You saved ${amount} USD by swapping stops for nearby budget alternatives.`,
    restoreOriginal: 'Restore original',
    tripDays: 'Itinerary days',
    dayCost: (amount: string) => `Day: ${amount} USD`,
    packing: 'Packing:',
    localCurrency: (code: string) => `Prices in USD · Local currency: ${code}`,
    emptyDay: 'There are no stops left on this day.',
    restoreTrip: 'Restore original itinerary',
  },
  stop: {
    swapFor: (name: string, cost: string) => `Swap for ${name} (${cost})`,
    swapped: '✓ Budget option applied',
    baseFare: 'Base price',
    remove: 'Remove stop',
    transit: (minutes: number, mode: string) => `${minutes} min ${mode}`,
  },
  drawer: {
    title: 'My trips',
    cloud: 'Synced with AWS DynamoDB',
    local: 'Local history (add amplify_outputs.json for cloud sync)',
    closePanel: 'Close panel',
    loading: 'Loading itineraries...',
    loadError: "Your trips couldn't be loaded.",
    emptyTitle: "You don't have saved trips yet",
    emptyText: 'Generate an AI itinerary or open a demo and press “Share Itinerary” to save it.',
    sourceCloud: 'Cloud',
    sourceLocal: 'Local',
  },
  budget: {
    live: 'LIVE BUDGET',
  },
  map: {
    title: 'Synced map',
    header: (day: number, stops: number) =>
      `DAY ${day} · ${stops} ${stops === 1 ? 'STOP' : 'STOPS'}`,
    aria: (destination: string) => `Interactive map of ${destination}`,
    projection: 'GEOGRAPHIC PROJECTION',
    pin: (n: number, name: string) => `Stop ${n}: ${name}`,
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    recenter: 'Recenter route',
  },
  api: {
    missingOutputs:
      'amplify_outputs.json is missing from the project root. Run `npx ampx sandbox` to connect the AWS backend.',
    generateFailed: "The itinerary couldn't be generated.",
    emptyResponse: 'The server returned an empty response.',
    invalidResponse: 'The AI returned an incomplete itinerary. Please try again.',
    saveFailed: 'Error saving the itinerary to DynamoDB.',
  },
};

export const MESSAGES: Record<Lang, Messages> = { es, en };

export function isLang(value: unknown): value is Lang {
  return value === 'es' || value === 'en';
}

/** Idioma guardado; si no hay, el del navegador (español por defecto). */
export function detectInitialLang(): Lang {
  try {
    const stored = localStorage.getItem(LANG_STORAGE_KEY);
    if (isLang(stored)) return stored;
  } catch {
    // localStorage no disponible
  }
  const browser = typeof navigator !== 'undefined' ? navigator.language : '';
  return browser?.toLowerCase().startsWith('en') ? 'en' : 'es';
}

// Idioma activo a nivel de módulo, para código fuera de React (cliente API).
let currentLang: Lang = typeof window === 'undefined' ? 'es' : detectInitialLang();

export function getCurrentLang(): Lang {
  return currentLang;
}

export function setCurrentLang(lang: Lang): void {
  currentLang = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // localStorage no disponible
  }
}

export function getMessages(lang: Lang = currentLang): Messages {
  return MESSAGES[lang];
}
