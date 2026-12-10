import assert from 'node:assert/strict';
import { beforeEach, describe, it } from 'node:test';
import { DEMO_TRIPS } from '../data/demos.js';
import {
  getActivePreviewTrip,
  getClientId,
  getDemoTrip,
  readLocalTrips,
  setActivePreviewTrip,
  writeLocalTrip,
} from './tripStorage.js';

const LOCAL_TRIPS_KEY = 'tempotrip_saved_trips_v1';

class MemoryStorage {
  private store = new Map<string, string>();

  get length(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
  }

  getItem(key: string): string | null {
    return this.store.get(key) ?? null;
  }

  key(index: number): string | null {
    return Array.from(this.store.keys())[index] ?? null;
  }

  removeItem(key: string): void {
    this.store.delete(key);
  }

  setItem(key: string, value: string): void {
    this.store.set(key, String(value));
  }
}

function installStorage(name: 'localStorage' | 'sessionStorage'): void {
  Object.defineProperty(globalThis, name, {
    value: new MemoryStorage(),
    configurable: true,
    writable: true,
  });
}

describe('tripStorage', () => {
  beforeEach(() => {
    installStorage('localStorage');
    installStorage('sessionStorage');
  });

  it('writeLocalTrip guarda y reemplaza por slug sin duplicar', () => {
    const trip = DEMO_TRIPS[0];
    writeLocalTrip(trip);
    writeLocalTrip({ ...trip, destination: 'Buenos Aires editado' });

    const trips = readLocalTrips();
    assert.equal(trips.length, 1);
    assert.equal(trips[0].destination, 'Buenos Aires editado');
  });

  it('writeLocalTrip limita el historial local a 20 viajes', () => {
    for (let i = 0; i < 25; i += 1) {
      writeLocalTrip({ ...DEMO_TRIPS[0], slug: `viaje-${i}` });
    }

    const trips = readLocalTrips();
    assert.equal(trips.length, 20);
    assert.equal(trips[0].slug, 'viaje-24');
  });

  it('readLocalTrips tolera JSON inválido y valores que no son arrays', () => {
    localStorage.setItem(LOCAL_TRIPS_KEY, 'not-json');
    assert.deepEqual(readLocalTrips(), []);

    localStorage.setItem(LOCAL_TRIPS_KEY, '{"a":1}');
    assert.deepEqual(readLocalTrips(), []);
  });

  it('readLocalTrips descarta entradas corruptas o sin días', () => {
    const valid = DEMO_TRIPS[0];
    localStorage.setItem(
      LOCAL_TRIPS_KEY,
      JSON.stringify([
        valid,
        { slug: 'sin-dias', days: [] },
        { slug: 'sin-paradas', days: [{ dayNumber: 1, stops: [{}] }] },
        null,
        'texto',
      ]),
    );

    assert.deepEqual(
      readLocalTrips().map((trip) => trip.slug),
      [valid.slug],
    );
  });

  it('getClientId genera y reutiliza el mismo identificador', () => {
    const first = getClientId();
    const second = getClientId();

    assert.ok(first.length > 0);
    assert.equal(first, second);
    assert.equal(localStorage.getItem('tempotrip_client_id_v1'), first);
  });

  it('guarda y recupera el preview de la sesión', () => {
    assert.equal(getActivePreviewTrip(), null);

    const plan = { ...DEMO_TRIPS[1], slug: 'preview-test' };
    setActivePreviewTrip(plan);
    assert.equal(getActivePreviewTrip()?.slug, 'preview-test');
  });

  it('getDemoTrip encuentra demos y devuelve null para slugs desconocidos', () => {
    assert.equal(getDemoTrip(DEMO_TRIPS[0].slug)?.destination, DEMO_TRIPS[0].destination);
    assert.equal(getDemoTrip('no-existe'), null);
  });
});
