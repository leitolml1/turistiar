import { getMessages, type Lang } from '../i18n/messages';
import type {
  Category,
  Suitability,
  TransitMode,
  TripDay,
  TripPlan,
  TripStop,
} from '../types/trip';

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatUsd(amount: number): string {
  const rounded = round2(amount);
  return Number.isInteger(rounded) ? `$${rounded}` : `$${rounded.toFixed(2)}`;
}

export function calculateDayTotal(day: TripDay): number {
  return round2(
    day.stops.reduce(
      (sum, stop) =>
        sum +
        stop.estimatedCostUsd +
        (stop.transitFromPrevious?.estimatedCostUsd ?? 0),
      0,
    ),
  );
}

export function calculateTripTotal(plan: TripPlan): number {
  return round2(plan.days.reduce((sum, day) => sum + calculateDayTotal(day), 0));
}

export function applyStopSwap(
  plan: TripPlan,
  dayNumber: number,
  stopId: string,
): { plan: TripPlan; savedUsd: number } {
  let savedUsd = 0;
  const days = plan.days.map((day) => {
    if (day.dayNumber !== dayNumber) return day;
    return {
      ...day,
      stops: day.stops.map((stop) => {
        if (stop.id !== stopId || !stop.budgetAlternative || stop.swapped) {
          return stop;
        }
        savedUsd = round2(
          Math.max(0, stop.estimatedCostUsd - stop.budgetAlternative.estimatedCostUsd),
        );
        return {
          ...stop,
          placeName: stop.budgetAlternative.name,
          estimatedCostUsd: stop.budgetAlternative.estimatedCostUsd,
          description: stop.budgetAlternative.reason || stop.description,
          // La foto era del lugar original: no corresponde a la alternativa
          imageUrl: null,
          swapped: true,
        };
      }),
    };
  });

  const nextPlan: TripPlan = { ...plan, days };
  nextPlan.estimatedTotalUsd = calculateTripTotal(nextPlan);
  return { plan: nextPlan, savedUsd };
}

export function optimizePlanBudget(plan: TripPlan): {
  plan: TripPlan;
  savedUsd: number;
} {
  let savedUsd = 0;
  const days = plan.days.map((day) => ({
    ...day,
    stops: day.stops.map((stop) => {
      if (!stop.budgetAlternative || stop.swapped) return stop;
      const delta = Math.max(
        0,
        stop.estimatedCostUsd - stop.budgetAlternative.estimatedCostUsd,
      );
      savedUsd = round2(savedUsd + delta);
      return {
        ...stop,
        placeName: stop.budgetAlternative.name,
        estimatedCostUsd: stop.budgetAlternative.estimatedCostUsd,
        description: stop.budgetAlternative.reason || stop.description,
        imageUrl: null,
        swapped: true,
      };
    }),
  }));

  const nextPlan: TripPlan = { ...plan, days };
  nextPlan.estimatedTotalUsd = calculateTripTotal(nextPlan);
  return { plan: nextPlan, savedUsd };
}

export function removeStopFromPlan(
  plan: TripPlan,
  dayNumber: number,
  stopId: string,
): TripPlan {
  const days = plan.days.map((day) => {
    if (day.dayNumber !== dayNumber) return day;
    const filtered = day.stops.filter((stop) => stop.id !== stopId);
    // La primera parada del día no tiene traslado previo
    const normalized = filtered.map((stop, idx) =>
      idx === 0 ? { ...stop, transitFromPrevious: null } : stop,
    );
    return { ...day, stops: normalized };
  });
  const nextPlan: TripPlan = { ...plan, days };
  nextPlan.estimatedTotalUsd = calculateTripTotal(nextPlan);
  return nextPlan;
}

export interface ProjectedPoint {
  stop: TripStop;
  index: number;
  x: number;
  y: number;
}

/**
 * Proyecta coordenadas reales (lat/lng) a un viewport SVG editorial para cualquier ciudad.
 * Si faltan coordenadas, distribuye los puntos de forma limpia sin colapsar.
 */
export function projectCoordinatesToMap(
  stops: TripStop[],
  width = 460,
  height = 520,
  padding = 68,
): ProjectedPoint[] {
  if (stops.length === 0) return [];

  const valid = stops
    .map((s) => s.coordinates)
    .filter((c): c is { lat: number; lng: number } => c !== null);

  if (valid.length === 0) {
    return stops.map((stop, index) => {
      const ratio = stops.length === 1 ? 0.5 : index / (stops.length - 1);
      return {
        stop,
        index,
        x: Math.round(padding + ratio * (width - padding * 2)),
        y: Math.round(
          height / 2 + Math.sin(index * 1.4) * Math.min(90, (height - padding * 2) / 3),
        ),
      };
    });
  }

  const lats = valid.map((c) => c.lat);
  const lngs = valid.map((c) => c.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const usableW = width - padding * 2;
  const usableH = height - padding * 2 - 44; // deja aire inferior para el tooltip flotante
  const spanLng = maxLng - minLng;
  const spanLat = maxLat - minLat;

  const projectCoord = (lat: number, lng: number) => {
    const nx = spanLng > 1e-5 ? (lng - minLng) / spanLng : 0.5;
    const ny = spanLat > 1e-5 ? 1 - (lat - minLat) / spanLat : 0.5;
    return {
      x: Math.round(padding + nx * usableW),
      y: Math.round(padding + ny * usableH),
    };
  };

  return stops.map((stop, index) => {
    if (stop.coordinates) {
      const pt = projectCoord(stop.coordinates.lat, stop.coordinates.lng);
      return { stop, index, ...pt };
    }
    const ratio = stops.length === 1 ? 0.5 : index / (stops.length - 1);
    return {
      stop,
      index,
      x: Math.round(padding + ratio * usableW),
      y: Math.round(padding + usableH * 0.5),
    };
  });
}

export function getCategoryMeta(category: Category, lang: Lang = 'es'): {
  label: string;
  bgClass: string;
  textClass: string;
  /** Borde de acento de la tarjeta de parada. */
  accentClass: string;
} {
  switch (category) {
    case 'CULTURE':
      return { label: getMessages(lang).categories.CULTURE, bgClass: 'bg-cat-culture-bg', textClass: 'text-cat-culture', accentClass: 'border-l-cat-culture' };
    case 'FOOD':
      return { label: getMessages(lang).categories.FOOD, bgClass: 'bg-cat-food-bg', textClass: 'text-cat-food', accentClass: 'border-l-cat-food' };
    case 'OUTDOOR':
      return { label: getMessages(lang).categories.OUTDOOR, bgClass: 'bg-cat-outdoor-bg', textClass: 'text-cat-outdoor', accentClass: 'border-l-cat-outdoor' };
    case 'NIGHTLIFE':
      return { label: getMessages(lang).categories.NIGHTLIFE, bgClass: 'bg-cat-nightlife-bg', textClass: 'text-cat-nightlife', accentClass: 'border-l-cat-nightlife' };
    case 'CAFE_BREAK':
      return { label: getMessages(lang).categories.CAFE_BREAK, bgClass: 'bg-cat-cafe-bg', textClass: 'text-cat-cafe', accentClass: 'border-l-cat-cafe' };
    case 'INDOOR':
      return { label: getMessages(lang).categories.INDOOR, bgClass: 'bg-cat-transit-bg', textClass: 'text-cat-transit', accentClass: 'border-l-cat-transit' };
    case 'SHOPPING':
      return { label: getMessages(lang).categories.SHOPPING, bgClass: 'bg-cat-cafe-bg', textClass: 'text-cat-cafe', accentClass: 'border-l-cat-cafe' };
    case 'RELAX':
      return { label: getMessages(lang).categories.RELAX, bgClass: 'bg-cat-outdoor-bg', textClass: 'text-cat-outdoor', accentClass: 'border-l-cat-outdoor' };
    default:
      return { label: getMessages(lang).categories.fallback, bgClass: 'bg-cat-culture-bg', textClass: 'text-cat-culture', accentClass: 'border-l-cat-culture' };
  }
}

export function getSuitabilityMeta(suitability: Suitability, lang: Lang = 'es'): {
  icon: string;
  label: string;
  badgeClass: string;
} {
  switch (suitability) {
    case 'SUNLIGHT_OPTIMAL':
      return {
        icon: 'wb_sunny',
        label: getMessages(lang).suitability.SUNLIGHT_OPTIMAL,
        badgeClass: 'bg-cat-outdoor-bg text-cat-outdoor',
      };
    case 'INDOOR_SHELTER':
    case 'INDOOR_COZY':
      return {
        icon: 'local_cafe',
        label: getMessages(lang).suitability.INDOOR_SHELTER,
        badgeClass: 'bg-cat-cafe-bg text-cat-cafe',
      };
    case 'EVENING_ATMOSPHERE':
      return {
        icon: 'nights_stay',
        label: getMessages(lang).suitability.EVENING_ATMOSPHERE,
        badgeClass: 'bg-cat-nightlife-bg text-cat-nightlife',
      };
    case 'WEATHER_SENSITIVE':
      return {
        icon: 'partly_cloudy_day',
        label: getMessages(lang).suitability.WEATHER_SENSITIVE,
        badgeClass: 'bg-warning-container text-on-warning-container',
      };
    case 'ANY_WEATHER':
    case 'ALL_WEATHER':
    default:
      return {
        icon: 'museum',
        label: getMessages(lang).suitability.ANY_WEATHER,
        badgeClass: 'bg-cat-transit-bg text-cat-transit',
      };
  }
}

export function getTransitMeta(mode: TransitMode, lang: Lang = 'es'): {
  icon: string;
  label: string;
} {
  switch (mode) {
    case 'WALK':
      return { icon: 'directions_walk', label: getMessages(lang).transit.WALK };
    case 'TRANSIT':
    case 'SUBWAY':
      return { icon: 'directions_subway', label: getMessages(lang).transit.TRANSIT };
    case 'TAXI':
      return { icon: 'local_taxi', label: getMessages(lang).transit.TAXI };
    case 'DRIVE':
      return { icon: 'directions_car', label: getMessages(lang).transit.DRIVE };
    default:
      return { icon: 'directions_walk', label: getMessages(lang).transit.fallback };
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const finiteOr = (v: unknown, fallback: number): number =>
  typeof v === 'number' && Number.isFinite(v) ? v : fallback;

const stringOr = (v: unknown, fallback = ''): string =>
  typeof v === 'string' ? v : fallback;

function sanitizeStop(raw: unknown, dayNumber: number, index: number): TripStop | null {
  if (!isRecord(raw)) return null;
  const placeName = stringOr(raw.placeName).trim();
  if (!placeName) return null;

  const coords = raw.coordinates;
  const lat = isRecord(coords) ? finiteOr(coords.lat, NaN) : NaN;
  const lng = isRecord(coords) ? finiteOr(coords.lng, NaN) : NaN;
  const coordinates = Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null;

  const transit = raw.transitFromPrevious;
  const alt = raw.budgetAlternative;
  const altName = isRecord(alt) ? stringOr(alt.name).trim() : '';

  return {
    id: stringOr(raw.id) || `stop-${dayNumber}-${index + 1}`,
    startTime: stringOr(raw.startTime),
    endTime: stringOr(raw.endTime),
    placeName,
    neighborhood: stringOr(raw.neighborhood),
    description: stringOr(raw.description),
    category: stringOr(raw.category, 'OUTDOOR') as Category,
    weatherSuitability: stringOr(raw.weatherSuitability, 'ANY_WEATHER') as Suitability,
    estimatedCostUsd: Math.max(0, finiteOr(raw.estimatedCostUsd, 0)),
    transitFromPrevious:
      index > 0 && isRecord(transit)
        ? {
            mode: stringOr(transit.mode, 'WALK') as TransitMode,
            durationMinutes: Math.max(0, finiteOr(transit.durationMinutes, 0)),
            estimatedCostUsd: Math.max(0, finiteOr(transit.estimatedCostUsd, 0)),
          }
        : null,
    coordinates,
    coordinatesSource: coordinates
      ? raw.coordinatesSource === 'location-service'
        ? 'location-service'
        : 'model'
      : null,
    budgetAlternative:
      isRecord(alt) && altName
        ? {
            name: altName,
            estimatedCostUsd: Math.max(0, finiteOr(alt.estimatedCostUsd, 0)),
            reason: stringOr(alt.reason),
          }
        : null,
    imageUrl: stringOr(raw.imageUrl) || null,
    ...(raw.swapped === true ? { swapped: true } : {}),
  };
}

/**
 * Normaliza días que vienen de fuentes no confiables (DynamoDB, localStorage,
 * versiones viejas del esquema) para que la UI nunca reciba campos faltantes.
 */
export function sanitizeDays(raw: unknown): TripDay[] {
  if (!Array.isArray(raw)) return [];
  const days: TripDay[] = [];
  for (const rawDay of raw) {
    if (!isRecord(rawDay) || !Array.isArray(rawDay.stops)) continue;
    const dayNumber = Math.max(1, Math.round(finiteOr(rawDay.dayNumber, days.length + 1)));
    const stops = rawDay.stops
      .map((stop, idx) => sanitizeStop(stop, dayNumber, idx))
      .filter((stop): stop is TripStop => stop !== null)
      .map((stop, idx) => (idx === 0 ? { ...stop, transitFromPrevious: null } : stop));
    if (stops.length === 0) continue;
    days.push({
      dayNumber,
      themeTitle: stringOr(rawDay.themeTitle) || `Día ${dayNumber}`,
      weatherNote: stringOr(rawDay.weatherNote),
      stops,
    });
  }
  return days;
}

/**
 * Los campos AWSJSON de AppSync pueden llegar serializados una o más veces
 * (p. ej. si la Lambda devuelve un string, AppSync lo vuelve a serializar).
 * Desenvuelve hasta `maxDepth` capas de JSON.
 */
export function unwrapJson(value: unknown, maxDepth = 3): unknown {
  let current = value;
  for (let i = 0; i < maxDepth && typeof current === 'string'; i++) {
    try {
      current = JSON.parse(current);
    } catch {
      return current;
    }
  }
  return current;
}

export function parseDaysJson(daysJson: unknown): TripDay[] {
  return sanitizeDays(unwrapJson(daysJson));
}

/**
 * Interpreta la respuesta de generateTripPlan. Devuelve null si no es un
 * itinerario utilizable (sin slug o sin días con paradas).
 */
export function parseTripPlanPayload(data: unknown): TripPlan | null {
  const value = unwrapJson(data);
  if (!isRecord(value)) return null;
  if (typeof value.slug !== 'string' || !value.slug.trim()) return null;
  const days = sanitizeDays(value.days);
  if (days.length === 0) return null;
  return { ...(value as unknown as TripPlan), days };
}

/** Huella de las paradas para saber si un itinerario fue editado. */
export function tripFingerprint(days: TripDay[]): string {
  return days
    .map(
      (day) =>
        `${day.dayNumber}:` +
        day.stops
          // Sin textos: la misma demo en otro idioma no cuenta como editada.
          .map((stop) => `${stop.id}|${stop.swapped ? 1 : 0}|${round2(stop.estimatedCostUsd)}`)
          .join(','),
    )
    .join(';');
}

/** Nuevo slug para guardar una variante editada sin pisar el original. */
export function createVariantSlug(slug: string): string {
  const base = slug.replace(/-[0-9a-f]{6}$/, '').slice(0, 40).replace(/-+$/, '') || 'viaje';
  const bytes = new Uint8Array(3);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  const suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${base}-${suffix}`;
}
