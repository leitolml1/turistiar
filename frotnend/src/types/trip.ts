export type Category =
  | 'OUTDOOR'
  | 'INDOOR'
  | 'FOOD'
  | 'CULTURE'
  | 'SHOPPING'
  | 'NIGHTLIFE'
  | 'RELAX'
  | 'CAFE_BREAK';

export type Suitability =
  | 'SUNLIGHT_OPTIMAL'
  | 'ANY_WEATHER'
  | 'INDOOR_SHELTER'
  | 'EVENING_ATMOSPHERE'
  | 'WEATHER_SENSITIVE'
  | 'INDOOR_COZY'
  | 'ALL_WEATHER';

export type TransitMode = 'WALK' | 'TRANSIT' | 'TAXI' | 'DRIVE' | 'SUBWAY';

export interface Coordinates {
  lat: number;
  lng: number;
}

export interface BudgetAlternative {
  name: string;
  estimatedCostUsd: number;
  reason: string;
}

export interface Transit {
  mode: TransitMode;
  durationMinutes: number;
  estimatedCostUsd: number;
}

export interface TripStop {
  id: string;
  startTime: string;
  endTime: string;
  placeName: string;
  neighborhood: string;
  description: string;
  category: Category;
  weatherSuitability: Suitability;
  estimatedCostUsd: number;
  transitFromPrevious: Transit | null;
  coordinates: Coordinates | null;
  coordinatesSource: 'model' | 'location-service' | null;
  budgetAlternative: BudgetAlternative | null;
  imageUrl: string | null;
  swapped?: boolean;
}

export interface TripDay {
  dayNumber: number;
  themeTitle: string;
  weatherNote: string;
  stops: TripStop[];
}

export interface TripPlan {
  slug: string;
  userPrompt: string;
  destination: string;
  country: string;
  seasonContext: string;
  targetBudgetUsd: number;
  estimatedTotalUsd: number;
  currencyCode: string;
  packingTips: string[];
  days: TripDay[];
  savedRecordId?: string;
}

export interface SavedTripSummary {
  id?: string;
  slug: string;
  destination: string;
  country: string;
  seasonContext: string;
  targetBudgetUsd: number;
  estimatedTotalUsd: number;
  daysCount: number;
  source: 'cloud' | 'local' | 'demo';
}

export type PaceOption = 'relajado' | 'equilibrado' | 'intenso';
