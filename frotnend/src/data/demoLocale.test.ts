import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MESSAGES } from '../i18n/messages.js';
import {
  applyStopSwap,
  getCategoryMeta,
  getSuitabilityMeta,
  getTransitMeta,
  removeStopFromPlan,
  tripFingerprint,
} from '../lib/tripUtils.js';
import {
  DEMO_TRANSLATIONS_EN,
  getDemoCards,
  getDemoTripForSlug,
  localizeDemoTrip,
} from './demoLocale.js';
import { DEMO_CARDS, DEMO_TRIPS } from './demos.js';

describe('demos en inglés', () => {
  it('cada demo tiene traducción de tarjeta, días y todas las paradas', () => {
    for (const trip of DEMO_TRIPS) {
      assert.ok(DEMO_TRANSLATIONS_EN.cards[trip.slug], `Falta tarjeta EN de ${trip.slug}`);
      const text = DEMO_TRANSLATIONS_EN.trips[trip.slug];
      assert.ok(text, `Falta viaje EN de ${trip.slug}`);
      for (const day of trip.days) {
        assert.ok(text.days[day.dayNumber], `Falta día ${day.dayNumber} EN de ${trip.slug}`);
        for (const stop of day.stops) {
          const stopText = text.stops[stop.id];
          assert.ok(stopText?.description, `Falta descripción EN de ${stop.id}`);
          if (stop.budgetAlternative) {
            assert.ok(stopText.altName && stopText.altReason, `Falta alternativa EN de ${stop.id}`);
          }
        }
      }
      // Sin ids huérfanos (paradas renombradas o borradas en demos.ts)
      const ids = new Set(trip.days.flatMap((d) => d.stops.map((s) => s.id)));
      for (const id of Object.keys(text.stops)) assert.ok(ids.has(id), `Id EN huérfano: ${id}`);
    }
  });

  it('las tarjetas y viajes traducidos conservan costos, horarios y coordenadas', () => {
    const cards = getDemoCards('en');
    assert.equal(cards.length, DEMO_CARDS.length);
    assert.equal(cards[1].title, 'Tokyo in Spring');
    assert.equal(cards[1].imageUrl, DEMO_CARDS[1].imageUrl);
    assert.equal(getDemoCards('es'), DEMO_CARDS);

    const en = getDemoTripForSlug('tokio-primavera', 'en')!;
    const es = DEMO_TRIPS[1];
    assert.equal(en.destination, 'Tokyo');
    assert.equal(en.days[0].stops[0].placeName, 'Senso-ji Temple & Nakamise');
    assert.equal(en.days[0].stops[0].startTime, es.days[0].stops[0].startTime);
    assert.deepEqual(en.days[0].stops[0].coordinates, es.days[0].stops[0].coordinates);
    assert.equal(tripFingerprint(en.days), tripFingerprint(es.days));
    assert.equal(getDemoTripForSlug('no-existe', 'en'), null);
    // No muta la demo base
    assert.equal(DEMO_TRIPS[1].destination, 'Tokio');
  });

  it('cambiar de idioma conserva intercambios y paradas eliminadas', () => {
    const base = getDemoTripForSlug('buenos-aires-invierno', 'es')!;
    const { plan: swapped } = applyStopSwap(base, 1, 'd1-1');
    const edited = removeStopFromPlan(swapped, 1, 'd1-2');
    const variant = { ...edited, slug: 'buenos-aires-invierno-a1b2c3' };

    const en = localizeDemoTrip(variant, 'en');
    const first = en.days[0].stops[0];
    assert.equal(first.id, 'd1-1');
    assert.equal(first.swapped, true);
    assert.equal(first.placeName, 'Basílica del Pilar & Feria Francia (Free)');
    assert.equal(first.estimatedCostUsd, swapped.days[0].stops[0].estimatedCostUsd);
    assert.ok(!en.days[0].stops.some((s) => s.id === 'd1-2'));
    assert.equal(en.slug, variant.slug);

    const back = localizeDemoTrip(en, 'es');
    assert.equal(back.days[0].stops[0].placeName, swapped.days[0].stops[0].placeName);
    assert.equal(back.destination, 'Buenos Aires');

    const generated = { ...base, slug: 'roma-123456' };
    assert.equal(localizeDemoTrip(generated, 'en'), generated);
  });

  it('las etiquetas de categoría, clima y traslado salen del idioma pedido', () => {
    assert.equal(getCategoryMeta('FOOD', 'en').label, 'Food');
    assert.equal(getSuitabilityMeta('EVENING_ATMOSPHERE', 'en').label, 'Evening vibe');
    assert.equal(getTransitMeta('WALK', 'en').label, 'walking');
    assert.equal(getTransitMeta('WALK').label, 'caminando');
    assert.equal(MESSAGES.en.common.days(1), 'day');
    assert.equal(MESSAGES.es.common.days(2), 'días');
    assert.equal(MESSAGES.en.paceSuffix('relajado'), ' (relaxed pace)');
    assert.equal(MESSAGES.en.home.suggestions.length, MESSAGES.es.home.suggestions.length);
  });
});
