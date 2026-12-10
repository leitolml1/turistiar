import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEMO_CARDS, DEMO_TRIPS } from './demos';
import { calculateTripTotal } from '../lib/tripUtils';

test('cada tarjeta demo tiene su viaje con días y total consistentes', () => {
  assert.equal(DEMO_CARDS.length, DEMO_TRIPS.length);

  for (const card of DEMO_CARDS) {
    const trip = DEMO_TRIPS.find((candidate) => candidate.slug === card.slug);
    assert.ok(trip, `Falta el viaje demo ${card.slug}`);

    const dayLabel = /(\d+)\s*días/i.exec(card.summary);
    assert.ok(dayLabel, `La tarjeta ${card.slug} no declara cantidad de días`);
    assert.equal(
      trip.days.length,
      Number(dayLabel[1]),
      `Los días de ${card.slug} no coinciden con la tarjeta`,
    );

    assert.equal(
      trip.estimatedTotalUsd,
      calculateTripTotal(trip),
      `El total declarado de ${card.slug} no coincide con la suma de sus paradas`,
    );
  }
});
