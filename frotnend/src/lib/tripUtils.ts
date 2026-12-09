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

export function getCategoryMeta(category: Category): {
  label: string;
  bgClass: string;
  textClass: string;
} {
  switch (category) {
    case 'CULTURE':
      return { label: 'Cultura', bgClass: 'bg-cat-culture-bg', textClass: 'text-cat-culture' };
    case 'FOOD':
      return { label: 'Gastronomía', bgClass: 'bg-cat-food-bg', textClass: 'text-cat-food' };
    case 'OUTDOOR':
      return { label: 'Aire libre', bgClass: 'bg-cat-outdoor-bg', textClass: 'text-cat-outdoor' };
    case 'NIGHTLIFE':
      return { label: 'Nocturno', bgClass: 'bg-cat-nightlife-bg', textClass: 'text-cat-nightlife' };
    case 'CAFE_BREAK':
      return { label: 'Café notable', bgClass: 'bg-cat-cafe-bg', textClass: 'text-cat-cafe' };
    case 'INDOOR':
      return { label: 'Interior', bgClass: 'bg-cat-transit-bg', textClass: 'text-cat-transit' };
    case 'SHOPPING':
      return { label: 'Compras', bgClass: 'bg-cat-cafe-bg', textClass: 'text-cat-cafe' };
    case 'RELAX':
      return { label: 'Relax', bgClass: 'bg-cat-outdoor-bg', textClass: 'text-cat-outdoor' };
    default:
      return { label: 'Actividad', bgClass: 'bg-cat-culture-bg', textClass: 'text-cat-culture' };
  }
}

export function getSuitabilityMeta(suitability: Suitability): {
  icon: string;
  label: string;
  badgeClass: string;
} {
  switch (suitability) {
    case 'SUNLIGHT_OPTIMAL':
      return {
        icon: 'wb_sunny',
        label: 'Aprovecha luz solar',
        badgeClass: 'bg-cat-outdoor-bg text-cat-outdoor',
      };
    case 'INDOOR_SHELTER':
    case 'INDOOR_COZY':
      return {
        icon: 'local_cafe',
        label: 'Refugio interior',
        badgeClass: 'bg-cat-cafe-bg text-cat-cafe',
      };
    case 'EVENING_ATMOSPHERE':
      return {
        icon: 'nights_stay',
        label: 'Ambiente nocturno',
        badgeClass: 'bg-cat-nightlife-bg text-cat-nightlife',
      };
    case 'WEATHER_SENSITIVE':
      return {
        icon: 'partly_cloudy_day',
        label: 'Depende del clima',
        badgeClass: 'bg-warning-container text-on-warning-container',
      };
    case 'ANY_WEATHER':
    case 'ALL_WEATHER':
    default:
      return {
        icon: 'museum',
        label: 'Todo clima',
        badgeClass: 'bg-cat-transit-bg text-cat-transit',
      };
  }
}

export function getTransitMeta(mode: TransitMode): {
  icon: string;
  label: string;
} {
  switch (mode) {
    case 'WALK':
      return { icon: 'directions_walk', label: 'caminando' };
    case 'TRANSIT':
    case 'SUBWAY':
      return { icon: 'directions_subway', label: 'transporte público' };
    case 'TAXI':
      return { icon: 'local_taxi', label: 'taxi' };
    case 'DRIVE':
      return { icon: 'directions_car', label: 'auto' };
    default:
      return { icon: 'directions_walk', label: 'traslado' };
  }
}

export function parseDaysJson(daysJson: unknown): TripDay[] {
  if (Array.isArray(daysJson)) return daysJson as TripDay[];
  if (typeof daysJson === 'string') {
    try {
      const parsed = JSON.parse(daysJson);
      return Array.isArray(parsed) ? (parsed as TripDay[]) : [];
    } catch {
      return [];
    }
  }
  return [];
}
