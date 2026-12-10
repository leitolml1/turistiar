import { useState } from 'react';
import { useI18n } from '../i18n/I18nProvider';
import { formatUsd, projectCoordinatesToMap } from '../lib/tripUtils';
import type { TripStop } from '../types/trip';

interface InteractiveMapProps {
  destination: string;
  dayNumber: number;
  stops: TripStop[];
  activeStopId: string;
  onSelectStop: (stopId: string) => void;
  heightClass?: string;
}

export function InteractiveMap({
  destination,
  dayNumber,
  stops,
  activeStopId,
  onSelectStop,
  heightClass = 'h-[540px]',
}: InteractiveMapProps) {
  const { m } = useI18n();
  const [zoom, setZoom] = useState(1);

  const width = 460;
  const height = 520;
  const points = projectCoordinatesToMap(stops, width, height);
  const polylinePoints = points.map((p) => `${p.x},${p.y}`).join(' ');

  const activePoint =
    points.find((p) => p.stop.id === activeStopId) ?? points[0] ?? null;

  const isBuenosAires = destination.toLowerCase().includes('buenos aires');

  const zoomWidth = width / zoom;
  const zoomHeight = height / zoom;
  const centerX = activePoint && zoom > 1 ? activePoint.x : width / 2;
  const centerY = activePoint && zoom > 1 ? activePoint.y : height / 2;
  const minX = Math.max(0, Math.min(width - zoomWidth, centerX - zoomWidth / 2));
  const minY = Math.max(0, Math.min(height - zoomHeight, centerY - zoomHeight / 2));

  return (
    <div className="rounded-xl bg-light-surface-container-lowest border border-light-outline-variant overflow-hidden flex flex-col shadow-sm">
      <div className="px-gutter-md py-gutter-sm border-b border-light-outline-variant flex items-center justify-between bg-light-surface-container-low">
        <div className="flex items-center gap-gutter-xs">
          <span className="material-symbols-outlined text-[18px] text-light-primary" aria-hidden="true">
            map
          </span>
          <span className="font-label text-label-lg text-light-on-surface">
            {m.map.title}
          </span>
        </div>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">
          {m.map.header(dayNumber, stops.length)}
        </span>
      </div>

      <div className={`relative w-full ${heightClass} bg-light-surface-container-low`}>
        <svg
          viewBox={`${minX} ${minY} ${zoomWidth} ${zoomHeight}`}
          className="w-full h-full select-none transition-all duration-surface-enter"
          role="img"
          aria-label={m.map.aria(destination)}
        >
          <defs>
            <pattern id="city-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="#F4F4F5"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect width={width} height={height} fill="#FFFFFF" />
          <rect width={width} height={height} fill="url(#city-grid)" />

          {isBuenosAires ? (
            <>
              <path
                d="M 350 0 L 460 0 L 460 520 L 395 520 Q 380 350 365 200 Z"
                fill="#E0F2FE"
              />
              <ellipse
                cx="145"
                cy="115"
                rx="55"
                ry="40"
                fill="#DCFCE7"
                stroke="#BBF7D0"
                strokeWidth="1"
              />
              <ellipse
                cx="265"
                cy="185"
                rx="28"
                ry="18"
                fill="#DCFCE7"
                stroke="#BBF7D0"
                strokeWidth="1"
              />
              <line x1="35" y1="85" x2="365" y2="260" stroke="#E4E4E7" strokeWidth="3.5" />
              <line x1="255" y1="40" x2="295" y2="480" stroke="#E4E4E7" strokeWidth="4" />
              <line x1="60" y1="305" x2="365" y2="310" stroke="#E4E4E7" strokeWidth="3" />
              <text
                x="412"
                y="130"
                fill="#4D6264"
                fontFamily="Plus Jakarta Sans"
                fontSize="10"
                fontWeight="600"
                transform="rotate(84 412 130)"
              >
                RÍO DE LA PLATA
              </text>
            </>
          ) : (
            <>
              <circle
                cx="230"
                cy="240"
                r="145"
                fill="none"
                stroke="#E4E4E7"
                strokeWidth="1.5"
                strokeDasharray="4 6"
              />
              <line x1="24" y1="240" x2="436" y2="240" stroke="#F4F4F5" strokeWidth="2.5" />
              <line x1="230" y1="24" x2="230" y2="450" stroke="#F4F4F5" strokeWidth="2.5" />
              <text
                x="24"
                y="34"
                fill="#71717A"
                fontFamily="JetBrains Mono"
                fontSize="10"
                letterSpacing="1.2"
              >
                {destination.toUpperCase()} · {m.map.projection}
              </text>
            </>
          )}

          {points.length > 1 && (
            <polyline
              className="route-animated"
              fill="none"
              stroke="#003A3E"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              points={polylinePoints}
            />
          )}

          {points.map((pt) => {
            const isActive = pt.stop.id === activePoint?.stop.id;
            const r = isActive ? 15 : 12;
            const fill = isActive ? '#50290C' : '#003A3E';
            return (
              <g
                key={pt.stop.id}
                className="cursor-pointer focus:outline-none"
                role="button"
                tabIndex={0}
                aria-label={m.map.pin(pt.index + 1, pt.stop.placeName)}
                aria-pressed={isActive}
                onClick={() => onSelectStop(pt.stop.id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    onSelectStop(pt.stop.id);
                  }
                }}
              >
                {isActive && (
                  <circle
                    className="pin-halo"
                    cx={pt.x}
                    cy={pt.y}
                    r="22"
                    fill="#50290C"
                  />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={r}
                  fill={fill}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                />
                <text
                  x={pt.x}
                  y={pt.y + 4}
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontFamily="JetBrains Mono"
                  fontSize="11"
                  fontWeight="600"
                >
                  {pt.index + 1}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Controles flotantes del mapa */}
        <div className="absolute top-gutter-md right-gutter-md flex flex-col gap-gutter-xs">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.2, +(z + 0.3).toFixed(1)))}
            aria-label={m.map.zoomIn}
            className="w-8 h-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant inline-flex items-center justify-center text-light-on-surface shadow-sm hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, +(z - 0.3).toFixed(1)))}
            aria-label={m.map.zoomOut}
            className="w-8 h-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant inline-flex items-center justify-center text-light-on-surface shadow-sm hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              remove
            </span>
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            aria-label={m.map.recenter}
            className="w-8 h-8 rounded-md bg-light-surface-container-lowest border border-light-outline-variant inline-flex items-center justify-center text-light-primary shadow-sm hover:border-light-primary"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              my_location
            </span>
          </button>
        </div>

        {/* Tarjeta flotante de parada activa */}
        {activePoint && (
          <div className="absolute bottom-gutter-md left-gutter-md right-gutter-md rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md shadow-sm">
            <div className="flex items-center gap-gutter-sm min-w-0">
              <span className="w-7 h-7 rounded-full bg-light-primary text-light-on-primary font-mono text-mono-sm inline-flex items-center justify-center shrink-0">
                {activePoint.index + 1}
              </span>
              <div className="min-w-0">
                <p className="font-title text-title-md text-light-on-surface truncate">
                  {activePoint.stop.placeName}
                </p>
                <p className="font-mono text-mono-sm text-light-on-surface-variant truncate">
                  {activePoint.stop.startTime} – {activePoint.stop.endTime}
                  {activePoint.stop.neighborhood ? ` · ${activePoint.stop.neighborhood}` : ''}
                </p>
              </div>
            </div>
            <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
              {formatUsd(activePoint.stop.estimatedCostUsd)} USD
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
