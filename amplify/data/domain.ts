export const CATEGORIES = [
  'OUTDOOR',
  'INDOOR',
  'FOOD',
  'CULTURE',
  'SHOPPING',
  'NIGHTLIFE',
  'RELAX',
  'CAFE_BREAK',
] as const;

export const SUITABILITIES = [
  'SUNLIGHT_OPTIMAL',
  'ANY_WEATHER',
  'INDOOR_SHELTER',
  'EVENING_ATMOSPHERE',
  'WEATHER_SENSITIVE',
  'INDOOR_COZY',
  'ALL_WEATHER',
] as const;

export const TRANSIT_MODES = [
  'WALK',
  'TRANSIT',
  'SUBWAY',
  'TAXI',
  'DRIVE',
] as const;

export type Category = (typeof CATEGORIES)[number];
export type Suitability = (typeof SUITABILITIES)[number];
export type TransitMode = (typeof TRANSIT_MODES)[number];
