import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../../amplify/data/resource';
import { getDemoTripForSlug } from '../data/demoLocale';
import { getCurrentLang, getMessages } from '../i18n/messages';
import type { SavedTripSummary, TripPlan } from '../types/trip';
import {
  getActivePreviewTrip,
  getClientId,
  readLocalTrips,
  setActivePreviewTrip,
  writeLocalTrip,
} from './tripStorage';
import {
  calculateTripTotal,
  createVariantSlug,
  parseDaysJson,
  parseTripPlanPayload,
  tripFingerprint,
} from './tripUtils';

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

export function isBackendConnected(): boolean {
  return configured;
}

function getClient() {
  if (!configured) {
    throw new Error(getMessages().api.missingOutputs);
  }
  return generateClient<Schema>();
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
    language: getCurrentLang(),
  });

  if (response.errors?.length) {
    throw new Error(response.errors[0].message || getMessages().api.generateFailed);
  }

  if (!response.data) {
    throw new Error(getMessages().api.emptyResponse);
  }

  const parsed = parseTripPlanPayload(response.data);
  if (!parsed) {
    throw new Error(getMessages().api.invalidResponse);
  }

  setActivePreviewTrip(parsed);
  writeLocalTrip(parsed);
  return parsed;
}

/**
 * Guarda el itinerario para compartirlo y devuelve el plan con el slug final.
 *
 * Los registros no se pueden actualizar (solo read/create), así que si el plan
 * fue editado respecto de lo ya guardado —o es una demo— se guarda como una
 * variante con slug nuevo. Así nadie pisa el viaje original ni las demos.
 */
export async function saveTripApi(plan: TripPlan): Promise<TripPlan> {
  const fingerprint = tripFingerprint(plan.days);
  const demo = getDemoTripForSlug(plan.slug);

  let target: TripPlan = plan;
  if (demo) {
    // Demo sin cambios: su URL ya funciona para cualquiera.
    if (tripFingerprint(demo.days) === fingerprint) return plan;
    target = { ...plan, slug: createVariantSlug(plan.slug), savedRecordId: undefined };
  }

  if (!configured) {
    writeLocalTrip(target);
    setActivePreviewTrip(target);
    return target;
  }

  const client = getClient();

  if (!demo) {
    const existing = await client.models.Trip.listTripBySlug({ slug: plan.slug });
    const existingItem = existing.data?.[0];
    if (existingItem) {
      if (tripFingerprint(parseDaysJson(existingItem.daysJson)) === fingerprint) {
        const unchanged: TripPlan = { ...plan, savedRecordId: existingItem.id };
        writeLocalTrip(unchanged);
        return unchanged;
      }
      target = { ...plan, slug: createVariantSlug(plan.slug), savedRecordId: undefined };
    }
  }

  const created = await client.models.Trip.create({
    slug: target.slug,
    clientId: getClientId(),
    userPrompt: target.userPrompt,
    destination: target.destination,
    country: target.country,
    seasonContext: target.seasonContext,
    targetBudgetUsd: target.targetBudgetUsd,
    estimatedTotalUsd: calculateTripTotal(target),
    currencyCode: target.currencyCode || 'USD',
    daysJson: JSON.stringify(target.days),
    packingTips: target.packingTips,
    isPublic: true,
  });

  if (created.errors?.length) {
    throw new Error(created.errors[0].message || getMessages().api.saveFailed);
  }

  const saved: TripPlan = {
    ...target,
    savedRecordId: created.data?.id,
  };
  writeLocalTrip(saved);
  setActivePreviewTrip(saved);
  return saved;
}

export async function getTripBySlugApi(slug: string): Promise<TripPlan | null> {
  if (slug === 'preview') {
    return getActivePreviewTrip() ?? getDemoTripForSlug('buenos-aires-invierno');
  }

  // Las demos son estáticas: ningún registro en la nube puede reemplazarlas.
  const demo = getDemoTripForSlug(slug);
  if (demo) return demo;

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

  return readLocalTrips().find((t) => t.slug === slug) ?? null;
}

export async function listSavedTripsApi(): Promise<SavedTripSummary[]> {
  const bySlug = new Map<string, SavedTripSummary>();

  if (configured) {
    try {
      const client = getClient();
      const res = await client.models.Trip.listTripsByClientId(
        { clientId: getClientId() },
        { limit: 25 },
      );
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
