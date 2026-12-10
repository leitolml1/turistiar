import { DEMO_TRIPS } from '../data/demos';
import type { TripPlan } from '../types/trip';

const LOCAL_TRIPS_KEY = 'tempotrip_saved_trips_v1';
const SESSION_PREVIEW_KEY = 'tempotrip_active_preview_v1';
const CLIENT_ID_KEY = 'tempotrip_client_id_v1';
const MAX_LOCAL_TRIPS = 20;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTripPlan(value: unknown): value is TripPlan {
  if (!isRecord(value)) return false;
  if (typeof value.slug !== 'string' || !value.slug) return false;
  if (!Array.isArray(value.days) || value.days.length === 0) return false;
  return value.days.every(
    (day) =>
      isRecord(day) &&
      Array.isArray(day.stops) &&
      day.stops.every((stop) => isRecord(stop) && typeof stop.id === 'string'),
  );
}

export function getClientId(): string {
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return 'local-anonymous';
  }
}

export function readLocalTrips(): TripPlan[] {
  try {
    const raw = localStorage.getItem(LOCAL_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTripPlan) : [];
  } catch {
    return [];
  }
}

export function writeLocalTrip(plan: TripPlan): void {
  try {
    const existing = readLocalTrips().filter((trip) => trip.slug !== plan.slug);
    const trimmed = [plan, ...existing].slice(0, MAX_LOCAL_TRIPS);
    localStorage.setItem(LOCAL_TRIPS_KEY, JSON.stringify(trimmed));
  } catch {
    // localStorage no disponible
  }
}

export function setActivePreviewTrip(plan: TripPlan): void {
  try {
    sessionStorage.setItem(SESSION_PREVIEW_KEY, JSON.stringify(plan));
  } catch {
    // sessionStorage no disponible
  }
}

export function getActivePreviewTrip(): TripPlan | null {
  try {
    const raw = sessionStorage.getItem(SESSION_PREVIEW_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isTripPlan(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function getDemoTrip(slug: string): TripPlan | null {
  return DEMO_TRIPS.find((trip) => trip.slug === slug) ?? null;
}
