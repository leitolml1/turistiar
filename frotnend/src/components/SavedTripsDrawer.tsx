import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { isBackendConnected, listSavedTripsApi } from '../lib/amplifyClient';
import { formatUsd } from '../lib/tripUtils';
import type { SavedTripSummary } from '../types/trip';

interface SavedTripsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function SavedTripsDrawer({ open, onClose }: SavedTripsDrawerProps) {
  const [trips, setTrips] = useState<SavedTripSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    setError(null);
    listSavedTripsApi()
      .then(setTrips)
      .catch((err) => {
        setTrips([]);
        setError(
          err instanceof Error ? err.message : 'No se pudieron cargar los viajes.',
        );
      })
      .finally(() => setLoading(false));
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-light-inverse-surface/40 backdrop-blur-[1px]">
      <div className="w-full max-w-md bg-light-surface-container-lowest h-full border-l border-light-outline-variant flex flex-col shadow-xl">
        <header className="px-gutter-lg py-gutter-md border-b border-light-outline-variant flex items-center justify-between">
          <div>
            <h2 className="font-title text-title-lg text-light-on-surface">Mis viajes</h2>
            <p className="font-mono text-mono-sm text-light-on-surface-variant">
              {isBackendConnected()
                ? 'Sincronizado con AWS DynamoDB'
                : 'Historial local (conecta amplify_outputs.json para nube)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="w-8 h-8 rounded-full border border-light-outline-variant inline-flex items-center justify-center hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-gutter-lg flex flex-col gap-gutter-md">
          {loading ? (
            <p className="font-body text-body-md text-light-on-surface-variant">
              Cargando itinerarios...
            </p>
          ) : error ? (
            <div className="rounded-lg bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-md">
              {error}
            </div>
          ) : trips.length === 0 ? (
            <div className="rounded-lg bg-light-surface-container-low border border-light-outline-variant p-gutter-lg text-center flex flex-col gap-gutter-sm">
              <span className="material-symbols-outlined text-[28px] text-light-primary mx-auto">
                explore
              </span>
              <p className="font-title text-title-md text-light-on-surface">
                Aún no tienes viajes guardados
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                Genera un itinerario con IA o abre una demo y presiona &ldquo;Compartir Itinerario&rdquo; para guardarlo.
              </p>
            </div>
          ) : (
            trips.map((trip) => (
              <Link
                key={trip.slug}
                to={`/trip/${trip.slug}`}
                onClick={onClose}
                className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md hover:border-light-primary transition-colors duration-state-change flex flex-col gap-gutter-xs"
              >
                <div className="flex items-center justify-between gap-gutter-sm">
                  <span className="font-title text-title-md text-light-on-surface">
                    {trip.destination}, {trip.country}
                  </span>
                  <span className="px-gutter-sm py-gutter-xs rounded-full bg-light-secondary-container text-light-on-secondary-container font-mono text-mono-sm">
                    {trip.source === 'cloud' ? 'Nube' : 'Local'}
                  </span>
                </div>
                <p className="font-mono text-mono-sm text-light-tertiary">
                  {trip.seasonContext}
                </p>
                <div className="flex items-center justify-between pt-gutter-xs border-t border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant">
                  <span>{trip.daysCount} días</span>
                  <span className="tabular-nums text-light-primary">
                    {formatUsd(trip.estimatedTotalUsd)} / {formatUsd(trip.targetBudgetUsd)} USD
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
