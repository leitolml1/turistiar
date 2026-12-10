import { useI18n } from '../i18n/I18nProvider';
import { formatUsd } from '../lib/tripUtils';

interface BudgetThermometerProps {
  totalUsd: number;
  targetUsd: number;
  compact?: boolean;
}

export function BudgetThermometer({
  totalUsd,
  targetUsd,
  compact = false,
}: BudgetThermometerProps) {
  const { m } = useI18n();
  const safeTarget = targetUsd > 0 ? targetUsd : Math.max(totalUsd, 1);
  const pct = Math.min(100, Math.round((totalUsd / safeTarget) * 100));

  const isOver = totalUsd > safeTarget;
  const isNear = !isOver && totalUsd > safeTarget * 0.9;

  const textColor = isOver
    ? 'text-light-error'
    : isNear
      ? 'text-warning'
      : 'text-success';

  const barColor = isOver
    ? 'bg-light-error'
    : isNear
      ? 'bg-warning'
      : 'bg-success';

  return (
    <div className={`flex flex-col gap-gutter-xs ${compact ? 'w-full' : 'min-w-[240px]'}`}>
      <div className="flex items-center justify-between gap-gutter-sm">
        <span className="font-label text-label-sm text-light-on-surface-variant">
          {m.budget.live}
        </span>
        <span
          className={`font-mono ${compact ? 'text-mono-sm' : 'text-mono-md'} tabular-nums ${textColor}`}
        >
          {formatUsd(totalUsd)} / {formatUsd(safeTarget)} USD
        </span>
      </div>
      <div
        className={`w-full ${compact ? 'h-1.5' : 'h-2'} rounded-full bg-light-surface-container-high overflow-hidden`}
      >
        <div
          className={`h-full rounded-full transition-all duration-surface-enter ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
