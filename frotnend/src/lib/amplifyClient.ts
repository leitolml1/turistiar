import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../../amplify/data/resource';
import { DEMO_TRIPS } from '../data/demos';
import type { SavedTripSummary, TripPlan } from '../types/trip';
import { calculateTripTotal, parseDaysJson } from './tripUtils';

const outputsModules = import.meta.glob<{ default: Record<string, unknown> }>(
  ['../../../amplify_outputs.json', '../../amplify_outputs.json'],
  { eager: true },
);

const firstOutputs = Object.values(outputsModules)[0]?.default;

let configured = false;
if (firstOutputs && typeof firstOutputs === 'object' && Object.keys(firstOutputs).length > 0) {
  Amplify.configure(firstOutputs as Parameters<typeof Amplify.configure>[0]);
  configured = true;
}

const LOCAL_TRIPS_KEY = 'tempotrip_saved_trips_v1';
const SESSION_PREVIEW_KEY = 'tempotrip_active_preview_v1';

export function isBackendConnected(): boolean {
  return configured;
}

function getClient() {
  if (!configured) {
    throw new Error(
      'Falta amplify_outputs.json en la raíz del proyecto. Ejecuta `npx ampx sandbox` para conectar el backend AWS.',
    );
  }
  return generateClient<Schema>();
}

function readLocalTrips(): TripPlan[] {
  try {
    const raw = localStorage.getItem(LOCAL_TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TripPlan[]) : [];
  } catch {
    return [];
  }
}

function writeLocalTrip(plan: TripPlan): void {
  try {
    const existing = readLocalTrips().filter((t) => t.slug !== plan.slug);
    localStorage.setItem(LOCAL_TRIPS_KEY, JSON.stringify([plan, ...existing].slice(0, 20)));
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

export async function generateTripPlanApi(input: {
  prompt: string;
  daysCount?: number | null;
  budgetUsd?: number | null;
}): Promise<TripPlan> {
  const client = getClient();
  const response = await client.queries.generateTripPlan({
    prompt: input.prompt,
    daysCount: input.daysCount ?? undefined,
    budgetUsd: input.budgetUsd ?? undefined,
  });

  if (response.errors?.length) {
    throw new Error(response.errors[0].message || 'No se pudo generar el itinerario.');
  }

  if (!response.data) {
    throw new Error('El servidor devolvió una respuesta vacía.');
  }

  const parsed =
    typeof response.data === 'string'
      ? (JSON.parse(response.data) as TripPlan)
      : (response.data as unknown as TripPlan);

  setActivePreviewTrip(parsed);
  writeLocalTrip(parsed);
  return parsed;
}

export async function saveTripApi(plan: TripPlan): Promise<TripPlan> {
  writeLocalTrip(plan);
  if (!configured) {
    return plan;
  }

  const client = getClient();

  // Evita duplicar si el slug ya está guardado en DynamoDB
  const existing = await client.models.Trip.listTripBySlug({ slug: plan.slug });
  const existingItem = existing.data?.[0];
  if (existingItem) {
    const updated: TripPlan = { ...plan, savedRecordId: existingItem.id };
    writeLocalTrip(updated);
    return updated;
  }

  const created = await client.models.Trip.create({
    slug: plan.slug,
    userPrompt: plan.userPrompt,
    destination: plan.destination,
    country: plan.country,
    seasonContext: plan.seasonContext,
    targetBudgetUsd: plan.targetBudgetUsd,
    estimatedTotalUsd: calculateTripTotal(plan),
    currencyCode: plan.currencyCode || 'USD',
    daysJson: JSON.stringify(plan.days),
    packingTips: plan.packingTips,
    isPublic: true,
  });

  if (created.errors?.length) {
    throw new Error(created.errors[0].message || 'Error al guardar el itinerario en DynamoDB.');
  }

  const saved: TripPlan = {
    ...plan,
    savedRecordId: created.data?.id,
  };
  writeLocalTrip(saved);
  setActivePreviewTrip(saved);
  return saved;
}

export async function getTripBySlugApi(slug: string): Promise<TripPlan | null> {
  if (slug === 'preview') {
    return getActivePreviewTrip() ?? DEMO_TRIPS[0];
  }

  const demoMatch = DEMO_TRIPS.find((d) => d.slug === slug);

  if (configured) {
    try {
      const client = getClient();
      const res = await client.models.Trip.listTripBySlug({ slug });
      const record = res.data?.[0];
      if (record) {
        return {
          slug: record.slug,
          userPrompt: record.userPrompt,
          destination: record.destination,
          country: record.country,
          seasonContext: record.seasonContext,
          targetBudgetUsd: record.targetBudgetUsd,
          estimatedTotalUsd: record.estimatedTotalUsd,
          currencyCode: record.currencyCode ?? 'USD',
          packingTips: (record.packingTips ?? []).filter((t): t is string => Boolean(t)),
          days: parseDaysJson(record.daysJson),
          savedRecordId: record.id,
        };
      }
    } catch {
      // Cae al respaldo local/demo si aún no hay conexión o permiso
    }
  }

  const localMatch = readLocalTrips().find((t) => t.slug === slug);
  if (localMatch) return localMatch;

  return demoMatch ?? null;
}

export async function listSavedTripsApi(): Promise<SavedTripSummary[]> {
  const bySlug = new Map<string, SavedTripSummary>();

  if (configured) {
    try {
      const client = getClient();
      const res = await client.models.Trip.list({ limit: 25 });
      for (const item of res.data ?? []) {
        const days = parseDaysJson(item.daysJson);
        bySlug.set(item.slug, {
          id: item.id,
          slug: item.slug,
          destination: item.destination,
          country: item.country,
          seasonContext: item.seasonContext,
          targetBudgetUsd: item.targetBudgetUsd,
          estimatedTotalUsd: item.estimatedTotalUsd,
          daysCount: days.length || 1,
          source: 'cloud',
        });
      }
    } catch {
      // Continúa con historial local
    }
  }

  for (const local of readLocalTrips()) {
    if (!bySlug.has(local.slug)) {
      bySlug.set(local.slug, {
        id: local.savedRecordId,
        slug: local.slug,
        destination: local.destination,
        country: local.country,
        seasonContext: local.seasonContext,
        targetBudgetUsd: local.targetBudgetUsd,
        estimatedTotalUsd: local.estimatedTotalUsd,
        daysCount: local.days.length,
        source: 'local',
      });
    }
  }

  return Array.from(bySlug.values());
}
