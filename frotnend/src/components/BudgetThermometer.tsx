import { useI18n } from '../i18n/I18nProvider';
import { formatUsd } from '../lib/tripUtils';

interface BudgetThermometerProps {
  totalUsd: number;
  targetUsd: number;
  compact?: boolean;
  /** "dark" para el encabezado oscuro del itinerario. */
  tone?: 'light' | 'dark';
}

export function BudgetThermometer({
  totalUsd,
  targetUsd,
  compact = false,
  tone = 'light',
}: BudgetThermometerProps) {
  const { m } = useI18n();
  const dark = tone === 'dark';
  const safeTarget = targetUsd > 0 ? targetUsd : Math.max(totalUsd, 1);
  const pct = Math.min(100, Math.round((totalUsd / safeTarget) * 100));

  const isOver = totalUsd > safeTarget;
  const isNear = !isOver && totalUsd > safeTarget * 0.9;

  const textColor = dark
    ? isOver
      ? 'text-[#FFB4AB]'
      : isNear
        ? 'text-[#FCD34D]'
        : 'text-[#86EFAC]'
    : isOver
      ? 'text-light-error'
      : isNear
        ? 'text-warning'
        : 'text-success';

  const barColor = isOver
    ? dark
      ? 'bg-[#F87171]'
      : 'bg-light-error'
    : isNear
      ? dark
        ? 'bg-[#FBBF24]'
        : 'bg-warning'
      : dark
        ? 'bg-[#4ADE80]'
        : 'bg-success';

  return (
    <div
      className={`flex flex-col gap-gutter-xs ${compact ? 'w-full' : 'min-w-[260px]'}`}
      role="meter"
      aria-label={m.budget.live}
      aria-valuemin={0}
      aria-valuemax={safeTarget}
      aria-valuenow={totalUsd}
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <span
          className={`font-label text-label-sm tracking-wider ${
            dark ? 'text-on-ink-muted' : 'text-light-on-surface-variant'
          }`}
        >
          {m.budget.live}
        </span>
        <span
          className={`font-mono ${compact ? 'text-mono-sm' : 'text-mono-md'} tabular-nums ${textColor}`}
        >
          {formatUsd(totalUsd)} / {formatUsd(safeTarget)} USD
        </span>
      </div>
      <div
        className={`w-full ${compact ? 'h-1.5' : 'h-2'} rounded-full overflow-hidden ${
          dark ? 'bg-white/10' : 'bg-light-surface-container-high'
        }`}
      >
        <div
          className={`h-full rounded-full transition-all duration-surface-enter ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
