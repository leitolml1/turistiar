import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  asCoordinates,
  asNumber,
  asTime,
  asTransitMode,
  createGenerateTripHandler,
  distanceKm,
  enrichStops,
  extractJson,
  lookupWikipediaImage,
  normalizePlan,
  normalizeStop,
  parseDaysCount,
  parseLanguage,
  refineCoordinates,
  slugify,
  type BedrockSender,
  type LocationSender,
} from './handler.js';

function makeEvent(args: {
  prompt: string;
  daysCount?: number | null;
  budgetUsd?: number | null;
  language?: string | null;
}) {
  return {
    arguments: {
      prompt: args.prompt,
      daysCount: args.daysCount ?? null,
      budgetUsd: args.budgetUsd ?? null,
      language: args.language ?? null,
    },
  } as Parameters<ReturnType<typeof createGenerateTripHandler>>[0];
}

describe('utilidades de normalización', () => {
  it('asNumber maneja números, strings válidos, strings vacíos y valores inválidos', () => {
    assert.equal(asNumber(42, -1), 42);
    assert.equal(asNumber(' 15.5 ', -1), 15.5);
    assert.equal(asNumber('', -1), -1);
    assert.equal(asNumber('   ', -1), -1);
    assert.equal(asNumber(null, -1), -1);
    assert.equal(asNumber(Number.NaN, -1), -1);
    assert.equal(asNumber(Number.POSITIVE_INFINITY, -1), -1);
  });

  it('asTime acepta HH:MM y H:MM con padding, y rechaza horas inválidas', () => {
    assert.equal(asTime('09:30', '08:00'), '09:30');
    assert.equal(asTime('9:30', '08:00'), '09:30');
    assert.equal(asTime(' 23:59 ', '08:00'), '23:59');
    assert.equal(asTime('24:00', '08:00'), '08:00');
    assert.equal(asTime('12:60', '08:00'), '08:00');
    assert.equal(asTime('mañana', '08:00'), '08:00');
  });

  it('asCoordinates valida rangos, descarta (0, 0) y rechaza strings vacíos', () => {
    assert.deepEqual(asCoordinates({ lat: -34.6, lng: -58.38 }), {
      lat: -34.6,
      lng: -58.38,
    });
    assert.equal(asCoordinates({ lat: 0, lng: 0 }), null);
    assert.equal(asCoordinates({ lat: '', lng: -58.38 }), null);
    assert.equal(asCoordinates({ lat: 91, lng: 0 }), null);
    assert.equal(asCoordinates({ lat: 10, lng: -181 }), null);
    assert.equal(asCoordinates(null), null);
  });

  it('distanceKm calcula distancia real y evita NaN en puntos antípodas', () => {
    const ba = { lat: -34.6037, lng: -58.3816 };
    const mvd = { lat: -34.9011, lng: -56.1645 };
    assert.equal(distanceKm(ba, ba), 0);

    const km = distanceKm(ba, mvd);
    assert.ok(km > 190 && km < 230, `distancia inesperada: ${km}`);

    const antipode = distanceKm({ lat: 0, lng: 0 }, { lat: 0, lng: 180 });
    assert.ok(Number.isFinite(antipode) && antipode > 20_000);
  });

  it('slugify elimina acentos, trunca a 40 caracteres y no deja guiones finales', () => {
    assert.equal(slugify('San Carlos de Bariloche'), 'san-carlos-de-bariloche');
    assert.equal(slugify('東京'), '');
    const longSlug = slugify('Ciudad muy larga con nombre extenso y guion final exacto');
    assert.ok(longSlug.length <= 40);
    assert.ok(!longSlug.endsWith('-'));
  });

  it('parseDaysCount trata 0 o negativos como null y acota entre 1 y el máximo', () => {
    assert.equal(parseDaysCount(null, 7), null);
    assert.equal(parseDaysCount(undefined, 7), null);
    assert.equal(parseDaysCount(0, 7), null);
    assert.equal(parseDaysCount(-3, 7), null);
    assert.equal(parseDaysCount(3.4, 7), 3);
    assert.equal(parseDaysCount(12, 7), 7);
  });
});

describe('extractJson', () => {
  it('extrae JSON puro, en bloques markdown o rodeado de texto con llaves', () => {
    assert.deepEqual(extractJson('{"destination":"Tokio","days":[]}'), {
      destination: 'Tokio',
      days: [],
    });

    assert.deepEqual(
      extractJson('Aquí tienes:\n```json\n{"destination":"Roma","days":[]}\n```'),
      { destination: 'Roma', days: [] },
    );

    assert.deepEqual(
      extractJson(
        'Claro, aquí está el plan: {"destination":"París","note":"Ciudad {luz}","days":[]} ¡Disfruta {tu viaje}!',
      ),
      { destination: 'París', note: 'Ciudad {luz}', days: [] },
    );
  });

  it('lanza errores claros ante ausencia de objeto o JSON corrupto', () => {
    assert.throws(() => extractJson('sin llaves'), /no devolvió un JSON reconocible/);
    assert.throws(() => extractJson('{invalid json}'), /JSON inválido/);
    assert.throws(
      () => extractJson('{"destination":"París","days":[{"stops":[]'),
      /JSON/,
    );
  });
});

describe('normalizeStop y normalizePlan', () => {
  it('normaliza paradas, descarta traslado en la primera y valida alternativas', () => {
    const first = normalizeStop(
      {
        placeName: 'Museo del Prado',
        startTime: '9:30',
        endTime: '12:00',
        category: 'culture',
        weatherSuitability: 'indoor_shelter',
        estimatedCostUsd: 16,
        transitFromPrevious: { mode: 'WALK', durationMinutes: 10, estimatedCostUsd: 5 },
        budgetAlternative: {
          name: 'Parque del Retiro',
          estimatedCostUsd: 0,
          reason: 'Gratis al lado',
        },
      },
      1,
      0,
    );

    assert.ok(first);
    assert.equal(first.id, 'stop-1-1');
    assert.equal(first.startTime, '09:30');
    assert.equal(first.category, 'CULTURE');
    assert.equal(first.weatherSuitability, 'INDOOR_SHELTER');
    assert.equal(first.transitFromPrevious, null);
    assert.deepEqual(first.budgetAlternative, {
      name: 'Parque del Retiro',
      estimatedCostUsd: 0,
      reason: 'Gratis al lado',
    });

    const second = normalizeStop(
      {
        placeName: 'Plaza Mayor',
        estimatedCostUsd: 0,
        transitFromPrevious: { mode: 'METRO', durationMinutes: 14.6, estimatedCostUsd: 2.5 },
        budgetAlternative: { name: 'Ignorada', estimatedCostUsd: 0, reason: 'Gratis' },
      },
      1,
      1,
    );

    assert.ok(second);
    assert.deepEqual(second.transitFromPrevious, {
      mode: 'SUBWAY',
      durationMinutes: 15,
      estimatedCostUsd: 2.5,
    });
    assert.equal(second.budgetAlternative, null);
  });

  it('preserva los enums extendidos y cae a los valores por defecto ante desconocidos', () => {
    const stop = normalizeStop(
      {
        placeName: 'Café Tortoni',
        category: 'cafe_break',
        weatherSuitability: 'indoor_cozy',
        transitFromPrevious: { mode: 'subway', durationMinutes: 12, estimatedCostUsd: 1 },
      },
      2,
      1,
    )!;

    assert.equal(stop.category, 'CAFE_BREAK');
    assert.equal(stop.weatherSuitability, 'INDOOR_COZY');
    assert.deepEqual(stop.transitFromPrevious, {
      mode: 'SUBWAY',
      durationMinutes: 12,
      estimatedCostUsd: 1,
    });

    const fallback = normalizeStop(
      { placeName: 'Lugar raro', category: 'PICNIC', weatherSuitability: 'MAGIC' },
      1,
      0,
    )!;
    assert.equal(fallback.category, 'OUTDOOR');
    assert.equal(fallback.weatherSuitability, 'ANY_WEATHER');
  });

  it('recalcula el total, valida moneda, respeta daysCount y descarta días vacíos', () => {
    const plan = normalizePlan(
      {
        destination: 'Buenos Aires',
        country: 'Argentina',
        currencyCode: '$',
        targetBudgetUsd: 500,
        estimatedTotalUsd: 9999,
        packingTips: ['Abrigo', '', 'Calzado cómodo'],
        days: [
          {
            themeTitle: 'Día 1',
            stops: [
              { placeName: '', estimatedCostUsd: 100 },
              {
                placeName: 'Jardín Japonés',
                estimatedCostUsd: 6,
                transitFromPrevious: { mode: 'WALK', durationMinutes: 20, estimatedCostUsd: 3 },
              },
              {
                placeName: 'MALBA',
                estimatedCostUsd: 10,
                transitFromPrevious: { mode: 'TRANSIT', durationMinutes: 15, estimatedCostUsd: 1.25 },
              },
            ],
          },
          {
            themeTitle: 'Día 2',
            stops: [{ placeName: 'San Telmo', estimatedCostUsd: 0 }],
          },
        ],
      },
      { prompt: '2 días en Buenos Aires', budgetUsd: 250, daysCount: 1 },
    );

    assert.equal(plan.days.length, 1);
    assert.equal(plan.days[0].stops[0].transitFromPrevious, null);
    assert.equal(plan.estimatedTotalUsd, 17.25);
    assert.equal(plan.targetBudgetUsd, 250);
    assert.equal(plan.currencyCode, 'USD');
    assert.deepEqual(plan.packingTips, ['Abrigo', 'Calzado cómodo']);
    assert.match(plan.slug, /^buenos-aires-[0-9a-f]{6}$/);
  });

  it('mapea alias de traslado y corrige horarios faltantes o invertidos', () => {
    assert.equal(asTransitMode('bus'), 'TRANSIT');
    assert.equal(asTransitMode('Metro'), 'SUBWAY');
    assert.equal(asTransitMode('car'), 'DRIVE');
    assert.equal(asTransitMode('public transit'), 'TRANSIT');
    assert.equal(asTransitMode('teleport'), 'WALK');

    const inverted = normalizeStop(
      { placeName: 'Museo', startTime: '15:00', endTime: '14:00' },
      1,
      0,
    )!;
    assert.equal(inverted.startTime, '15:00');
    assert.equal(inverted.endTime, '16:30');

    const plan = normalizePlan(
      {
        destination: 'Madrid',
        days: [
          {
            stops: [
              { placeName: 'Prado', startTime: '10:00', endTime: '12:00' },
              { placeName: 'Retiro' },
              { placeName: 'Cena tardía', startTime: '23:00' },
            ],
          },
        ],
      },
      { prompt: 'Madrid', budgetUsd: null },
    );
    const [, retiro, cena] = plan.days[0].stops;
    assert.equal(retiro.startTime, '12:00');
    assert.equal(retiro.endTime, '13:30');
    assert.equal(cena.endTime, '23:59');
  });

  it('falla si no hay días o paradas válidas', () => {
    assert.throws(
      () => normalizePlan({ days: [] }, { prompt: 'viaje', budgetUsd: null }),
      /sin días/,
    );
    assert.throws(
      () =>
        normalizePlan(
          { days: [{ stops: [{ placeName: '' }] }] },
          { prompt: 'viaje', budgetUsd: null },
        ),
      /paradas válidas/,
    );
  });
});

describe('enriquecimiento (Wikipedia y Location Service)', () => {
  it('lookupWikipediaImage hace fallback de es a en', async () => {
    const calls: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      calls.push(url);
      if (url.startsWith('https://es.wikipedia.org')) {
        return new Response(JSON.stringify({ query: { pages: {} } }), { status: 200 });
      }
      return new Response(
        JSON.stringify({
          query: {
            pages: {
              '123': { thumbnail: { source: 'https://upload.wikimedia.org/test.jpg' } },
            },
          },
        }),
        { status: 200 },
      );
    };

    const img = await lookupWikipediaImage(
      'Museo Louvre',
      AbortSignal.timeout(2000),
      mockFetch,
    );
    assert.equal(img, 'https://upload.wikimedia.org/test.jpg');
    assert.equal(calls.length, 2);
  });

  it('refineCoordinates actualiza coordenadas cercanas y descarta homónimos > 40 km', async () => {
    const closeLocation: LocationSender = {
      async send() {
        return {
          Results: [{ Place: { Geometry: { Point: [-58.41, -34.576] } } }],
        };
      },
    };
    const farLocation: LocationSender = {
      async send() {
        return {
          Results: [{ Place: { Geometry: { Point: [139.69, 35.68] } } }],
        };
      },
    };

    const stopClose = normalizeStop(
      { placeName: 'Jardín Japonés', coordinates: { lat: -34.5754, lng: -58.4093 } },
      1,
      0,
    )!;
    await refineCoordinates(
      stopClose,
      'Buenos Aires',
      'Argentina',
      AbortSignal.timeout(2000),
      closeLocation,
      'my-index',
    );
    assert.equal(stopClose.coordinatesSource, 'location-service');
    assert.deepEqual(stopClose.coordinates, { lat: -34.576, lng: -58.41 });

    const stopFar = normalizeStop(
      { placeName: 'Jardín Japonés', coordinates: { lat: -34.5754, lng: -58.4093 } },
      1,
      0,
    )!;
    await refineCoordinates(
      stopFar,
      'Buenos Aires',
      'Argentina',
      AbortSignal.timeout(2000),
      farLocation,
      'my-index',
    );
    assert.equal(stopFar.coordinatesSource, 'model');
    assert.deepEqual(stopFar.coordinates, { lat: -34.5754, lng: -58.4093 });
  });

  it('enrichStops reutiliza caché de imágenes y omite fallbacks sintéticos en queries', async () => {
    const queriedUrls: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      queriedUrls.push(String(input));
      return new Response(
        JSON.stringify({
          query: { pages: { '1': { thumbnail: { source: 'https://img/place.jpg' } } } },
        }),
        { status: 200 },
      );
    };

    const locationTexts: string[] = [];
    const mockLocation: LocationSender = {
      async send(cmd) {
        locationTexts.push(cmd.input.Text ?? '');
        return { Results: [] };
      },
    };

    const plan = normalizePlan(
      {
        days: [
          {
            stops: [
              { placeName: 'Obelisco', neighborhood: 'Centro' },
              { placeName: 'obelisco', neighborhood: 'Centro' },
            ],
          },
        ],
      },
      { prompt: 'paseo corto', budgetUsd: null },
    );

    await enrichStops(plan, {
      fetchFn: mockFetch,
      locationClient: mockLocation,
      placeIndexName: 'idx',
    });

    assert.equal(queriedUrls.length, 1);
    assert.ok(!queriedUrls[0].includes('Destino'));
    assert.equal(locationTexts[0], 'Obelisco, Centro');
    assert.equal(plan.days[0].stops[0].imageUrl, 'https://img/place.jpg');
    assert.equal(plan.days[0].stops[1].imageUrl, 'https://img/place.jpg');
  });

  it('enrichStops resuelve sin error cuando el timeout aborta las consultas', async () => {
    const hangingFetch: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        const signal = init?.signal;
        if (!signal) return;
        signal.addEventListener('abort', () =>
          reject(new DOMException('Aborted', 'AbortError')),
        );
      });

    const plan = normalizePlan(
      { days: [{ stops: [{ placeName: 'Plaza Mayor' }] }] },
      { prompt: 'paseo corto', budgetUsd: null },
    );

    await enrichStops(plan, {
      fetchFn: hangingFetch,
      locationClient: null,
      timeoutMs: 25,
    });

    assert.equal(plan.days[0].stops[0].imageUrl, null);
  });
});

describe('createGenerateTripHandler (integración)', () => {
  it('valida longitud mínima de prompt y maneja errores de Bedrock', async () => {
    const rejectHandler = createGenerateTripHandler({
      bedrockClient: {
        async send() {
          throw new Error('no debería llamarse');
        },
      },
    });
    await assert.rejects(
      () => rejectHandler(makeEvent({ prompt: 'hola' }), {} as never, () => {}),
      /más de detalle/,
    );

    const maxTokensHandler = createGenerateTripHandler({
      bedrockClient: {
        async send() {
          return { stopReason: 'max_tokens', output: { message: { content: [{ text: '{}' }] } } };
        },
      },
    });
    await assert.rejects(
      () =>
        maxTokensHandler(
          makeEvent({ prompt: 'Quiero un viaje largo por Europa' }),
          {} as never,
          () => {},
        ),
      /demasiado largo/,
    );

    const timeoutHandler = createGenerateTripHandler({
      bedrockClient: {
        async send() {
          const err = new Error('aborted');
          err.name = 'TimeoutError';
          throw err;
        },
      },
    });
    await assert.rejects(
      () =>
        timeoutHandler(
          makeEvent({ prompt: '3 días en Kyoto en primavera' }),
          {} as never,
          () => {},
        ),
      /tardó demasiado/,
    );
  });

  it('traduce el filtro de contenido de Bedrock a un error claro', async () => {
    const handler = createGenerateTripHandler({
      bedrockClient: {
        async send() {
          return {
            stopReason: 'guardrail_intervened',
            output: { message: { content: [] } },
          };
        },
      },
    });

    await assert.rejects(
      () =>
        handler(
          makeEvent({ prompt: 'Un viaje tranquilo a Roma' }),
          {} as never,
          () => {},
        ),
      /políticas de contenido/,
    );
  });

  it('ejecuta el flujo completo y devuelve AWSJSON serializado válido', async () => {
    let capturedUserText = '';
    const mockBedrock: BedrockSender = {
      async send(command) {
        const msg = command.input.messages?.[0]?.content?.[0];
        capturedUserText = msg && 'text' in msg && msg.text ? msg.text : '';
        return {
          stopReason: 'end_turn',
          output: {
            message: {
              content: [
                {
                  text: JSON.stringify({
                    destination: 'Kioto',
                    country: 'Japón',
                    seasonContext: 'Primavera · 12°C–20°C · Anochece 18:20',
                    currencyCode: 'JPY',
                    packingTips: ['Paraguas compacto', 'Calzado cómodo', 'Chaqueta liviana'],
                    days: [
                      {
                        dayNumber: 1,
                        themeTitle: 'Templos y cerezos',
                        weatherNote: 'Luz ideal hasta las 17:30',
                        stops: [
                          {
                            placeName: 'Fushimi Inari',
                            neighborhood: 'Fushimi',
                            startTime: '8:30',
                            endTime: '10:30',
                            category: 'OUTDOOR',
                            weatherSuitability: 'SUNLIGHT_OPTIMAL',
                            estimatedCostUsd: 0,
                            coordinates: { lat: 34.9671, lng: 135.7727 },
                          },
                          {
                            placeName: 'Mercado Nishiki',
                            neighborhood: 'Nakagyo',
                            startTime: '11:00',
                            endTime: '13:00',
                            category: 'FOOD',
                            weatherSuitability: 'INDOOR_SHELTER',
                            estimatedCostUsd: 18,
                            transitFromPrevious: {
                              mode: 'TRANSIT',
                              durationMinutes: 20,
                              estimatedCostUsd: 2.5,
                            },
                            coordinates: { lat: 35.005, lng: 135.7649 },
                            budgetAlternative: {
                              name: 'Onigiri en konbini',
                              estimatedCostUsd: 4,
                              reason: 'Opción rápida y económica',
                            },
                          },
                        ],
                      },
                    ],
                  }),
                },
              ],
            },
          },
        };
      },
    };

    const handler = createGenerateTripHandler({
      bedrockClient: mockBedrock,
      locationClient: null,
      fetchFn: async () =>
        new Response(
          JSON.stringify({
            query: { pages: { '1': { thumbnail: { source: 'https://img/kyoto.jpg' } } } },
          }),
          { status: 200 },
        ),
    });

    const rawResult = await handler(
      makeEvent({ prompt: 'Viaje primaveral a Kioto', daysCount: 0, budgetUsd: 150 }),
      {} as never,
      () => {},
    );

    assert.equal(typeof rawResult, 'string');
    assert.ok(capturedUserText.includes('Cantidad de días: no especificada'));
    assert.ok(capturedUserText.includes('Presupuesto total (obligatorio): 150 USD'));

    const parsed = JSON.parse(rawResult as string);
    assert.equal(parsed.destination, 'Kioto');
    assert.equal(parsed.currencyCode, 'JPY');
    assert.equal(parsed.targetBudgetUsd, 150);
    assert.equal(parsed.estimatedTotalUsd, 20.5);
    assert.equal(parsed.days[0].stops[0].startTime, '08:30');
    assert.equal(parsed.days[0].stops[0].imageUrl, 'https://img/kyoto.jpg');
  });

  it('genera en inglés: idioma en el mensaje, errores y textos de relleno', async () => {
    assert.equal(parseLanguage('en'), 'en');
    assert.equal(parseLanguage('en-US'), 'en');
    assert.equal(parseLanguage('es'), 'es');
    assert.equal(parseLanguage(null), 'es');
    assert.equal(parseLanguage('fr'), 'es');

    const shortHandler = createGenerateTripHandler({
      bedrockClient: {
        async send() {
          throw new Error('no debería llamarse');
        },
      },
    });
    await assert.rejects(
      () => shortHandler(makeEvent({ prompt: 'hi', language: 'en' }), {} as never, () => {}),
      /more detail/,
    );

    let capturedUserText = '';
    const handler = createGenerateTripHandler({
      bedrockClient: {
        async send(command) {
          const msg = command.input.messages?.[0]?.content?.[0];
          capturedUserText = msg && 'text' in msg && msg.text ? msg.text : '';
          return {
            stopReason: 'end_turn',
            output: {
              message: {
                content: [{ text: JSON.stringify({ days: [{ stops: [{ placeName: 'Colosseum' }] }] }) }],
              },
            },
          };
        },
      },
      locationClient: null,
      fetchFn: async () => new Response('{}', { status: 200 }),
    });

    const parsed = JSON.parse(
      (await handler(
        makeEvent({ prompt: '3 days in Rome in summer', language: 'en' }),
        {} as never,
        () => {},
      )) as string,
    );
    assert.ok(capturedUserText.includes('Idioma de salida (obligatorio): English'));
    assert.equal(parsed.days[0].themeTitle, 'Day 1');
    assert.equal(parsed.destination, 'Destination');
    assert.equal(parsed.country, 'Unknown');
    assert.match(parsed.slug, /^destination-[0-9a-f]{6}$/);
  });
});
