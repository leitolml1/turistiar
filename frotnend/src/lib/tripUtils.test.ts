import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEMO_TRIPS } from '../data/demos.js';
import {
  applyStopSwap,
  calculateDayTotal,
  calculateTripTotal,
  formatUsd,
  getCategoryMeta,
  getSuitabilityMeta,
  getTransitMeta,
  optimizePlanBudget,
  createVariantSlug,
  parseDaysJson,
  parseTripPlanPayload,
  projectCoordinatesToMap,
  removeStopFromPlan,
  sanitizeDays,
  tripFingerprint,
} from './tripUtils.js';

describe('tripUtils', () => {
  it('calcula totales por día y viaje incluyendo traslados', () => {
    const ba = DEMO_TRIPS[0];
    assert.equal(calculateDayTotal(ba.days[0]), 124);
    assert.equal(calculateTripTotal(ba), 304);
    assert.equal(formatUsd(10), '$10');
    assert.equal(formatUsd(10.5), '$10.50');
  });

  it('applyStopSwap reemplaza parada por alternativa económica y recalcula total', () => {
    const ba = DEMO_TRIPS[0];
    const before = calculateTripTotal(ba);
    const { plan: after, savedUsd } = applyStopSwap(ba, 1, 'd1-1');

    assert.equal(savedUsd, 14);
    assert.equal(calculateTripTotal(after), before - 14);
    assert.equal(after.days[0].stops[0].swapped, true);
    assert.equal(after.days[0].stops[0].estimatedCostUsd, 0);

    // Una segunda llamada sobre la misma parada no vuelve a descontar
    const { savedUsd: secondSaved } = applyStopSwap(after, 1, 'd1-1');
    assert.equal(secondSaved, 0);
  });

  it('optimizePlanBudget aplica todas las alternativas disponibles', () => {
    const ba = DEMO_TRIPS[0];
    const { plan: optimized, savedUsd } = optimizePlanBudget(ba);
    assert.ok(savedUsd > 100);
    assert.ok(calculateTripTotal(optimized) < optimized.targetBudgetUsd);
  });

  it('optimizePlanBudget es idempotente y no descuenta dos veces', () => {
    const first = optimizePlanBudget(DEMO_TRIPS[0]);
    const second = optimizePlanBudget(first.plan);

    assert.equal(second.savedUsd, 0);
    assert.equal(calculateTripTotal(second.plan), calculateTripTotal(first.plan));
  });

  it('removeStopFromPlan elimina parada y limpia transitFromPrevious si pasa a ser primera', () => {
    const ba = DEMO_TRIPS[0];
    const updated = removeStopFromPlan(ba, 1, 'd1-1');
    assert.equal(updated.days[0].stops[0].id, 'd1-2');
    assert.equal(updated.days[0].stops[0].transitFromPrevious, null);
  });

  it('projectCoordinatesToMap proyecta coordenadas reales y maneja paradas sin coords', () => {
    const ba = DEMO_TRIPS[0];
    const pts = projectCoordinatesToMap(ba.days[0].stops, 460, 520);
    assert.equal(pts.length, 5);
    for (const pt of pts) {
      assert.ok(pt.x >= 0 && pt.x <= 460);
      assert.ok(pt.y >= 0 && pt.y <= 520);
    }

    const noCoordsPts = projectCoordinatesToMap(
      [{ ...ba.days[0].stops[0], coordinates: null }],
      460,
      520,
    );
    assert.equal(noCoordsPts.length, 1);
    assert.ok(Number.isFinite(noCoordsPts[0].x) && Number.isFinite(noCoordsPts[0].y));
  });

  it('mapea enums del backend y parsea daysJson en string o array', () => {
    assert.equal(getCategoryMeta('CULTURE').label, 'Cultura');
    assert.equal(getCategoryMeta('SHOPPING').label, 'Compras');
    assert.equal(getSuitabilityMeta('SUNLIGHT_OPTIMAL').icon, 'wb_sunny');
    assert.equal(getSuitabilityMeta('INDOOR_SHELTER').label, 'Refugio interior');
    assert.equal(getTransitMeta('TRANSIT').label, 'transporte público');

    const sampleDays = DEMO_TRIPS[0].days;
    assert.equal(parseDaysJson(JSON.stringify(sampleDays)).length, 3);
    assert.equal(parseDaysJson(sampleDays).length, 3);
    assert.deepEqual(parseDaysJson('invalid-json'), []);
  });

  it('sanitizeDays completa campos faltantes y descarta paradas o días inválidos', () => {
    const days = sanitizeDays([
      {
        dayNumber: 1,
        stops: [
          null,
          { placeName: '' },
          {
            placeName: 'Plaza',
            estimatedCostUsd: 'caro',
            coordinates: { lat: 'x', lng: 2 },
            transitFromPrevious: { mode: 'WALK', durationMinutes: 5, estimatedCostUsd: 1 },
            budgetAlternative: { name: '', estimatedCostUsd: 0 },
          },
          { id: 'b', placeName: 'Museo', estimatedCostUsd: 12, swapped: true },
        ],
      },
      { dayNumber: 2, stops: [] },
      'basura',
    ]);

    assert.equal(days.length, 1);
    assert.equal(days[0].themeTitle, 'Día 1');
    const [plaza, museo] = days[0].stops;
    assert.equal(plaza.id, 'stop-1-3');
    assert.equal(plaza.estimatedCostUsd, 0);
    assert.equal(plaza.coordinates, null);
    assert.equal(plaza.transitFromPrevious, null);
    assert.equal(plaza.budgetAlternative, null);
    assert.equal(museo.swapped, true);
    assert.deepEqual(sanitizeDays(null), []);
  });

  it('el intercambio quita la foto del lugar original y cambia la huella del viaje', () => {
    const ba = DEMO_TRIPS[0];
    const stop = ba.days[0].stops.find((s) => s.budgetAlternative)!;
    const before = tripFingerprint(ba.days);
    const { plan } = applyStopSwap(
      { ...ba, days: ba.days.map((d) => ({ ...d, stops: d.stops.map((s) => ({ ...s, imageUrl: 'x.jpg' })) })) },
      ba.days[0].dayNumber,
      stop.id,
    );
    const swapped = plan.days[0].stops.find((s) => s.id === stop.id)!;
    assert.equal(swapped.imageUrl, null);
    assert.notEqual(tripFingerprint(plan.days), before);
    assert.equal(tripFingerprint(structuredClone(ba.days)), before);
  });

  it('createVariantSlug conserva la base y reemplaza el sufijo aleatorio', () => {
    assert.match(createVariantSlug('buenos-aires-invierno'), /^buenos-aires-invierno-[0-9a-f]{6}$/);
    assert.match(createVariantSlug('roma-1a2b3c'), /^roma-[0-9a-f]{6}$/);
    assert.match(createVariantSlug(''), /^viaje-[0-9a-f]{6}$/);
  });
});

describe('parseTripPlanPayload (respuesta AWSJSON de generateTripPlan)', () => {
  const plan = DEMO_TRIPS[0];

  it('acepta el plan como objeto, JSON simple o JSON doblemente serializado', () => {
    const once = JSON.stringify(plan);
    const twice = JSON.stringify(once);
    for (const payload of [plan, once, twice]) {
      const parsed = parseTripPlanPayload(payload);
      assert.ok(parsed, 'debería parsear');
      assert.equal(parsed.slug, plan.slug);
      assert.equal(parsed.days.length, plan.days.length);
    }
  });

  it('rechaza respuestas sin slug, sin días o inválidas', () => {
    assert.equal(parseTripPlanPayload(JSON.stringify({ ...plan, slug: undefined })), null);
    assert.equal(parseTripPlanPayload(JSON.stringify({ ...plan, days: [] })), null);
    assert.equal(parseTripPlanPayload('no es json'), null);
    assert.equal(parseTripPlanPayload(null), null);
  });

  it('parseDaysJson también desenvuelve daysJson doblemente serializado', () => {
    const twice = JSON.stringify(JSON.stringify(plan.days));
    assert.equal(parseDaysJson(twice).length, plan.days.length);
  });
});
