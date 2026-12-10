import { DEMO_TRIPS } from '../data/demos';
import type { TripPlan } from '../types/trip';

const LOCAL_TRIPS_KEY = 'tempotrip_saved_trips_v1';
const SESSION_PREVIEW_KEY = 'tempotrip_active_preview_v1';
const MAX_LOCAL_TRIPS = 20;

export function readLocalTrips(): TripPlan[] {
  try {
    const raw = localStorage.getItem(LOCAL_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TripPlan[]) : [];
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
    return raw ? (JSON.parse(raw) as TripPlan) : null;
  } catch {
    return null;
  }
}

export function getDemoTrip(slug: string): TripPlan | null {
  return DEMO_TRIPS.find((trip) => trip.slug === slug) ?? null;
}
