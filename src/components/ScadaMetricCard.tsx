import React from 'react';

export type MetricTone = 'neutral' | 'cyan' | 'emerald' | 'amber' | 'crimson';

interface ScadaMetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  tone?: MetricTone;
  statusLabel?: string;
}

const TONE_VALUE_CLASSES: Record<MetricTone, string> = {
  neutral: 'text-slate-100',
  cyan: 'text-cyan-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
  crimson: 'text-rose-400',
};

const TONE_STATUS_CLASSES: Record<MetricTone, string> = {
  neutral: 'text-slate-400',
  cyan: 'text-cyan-400',
  emerald: 'text-emerald-400',
  amber: 'text-amber-400',
  crimson: 'text-rose-400',
};

export const ScadaMetricCard: React.FC<ScadaMetricCardProps> = ({
  label,
  value,
  unit,
  subtext,
  tone = 'neutral',
  statusLabel,
}) => {
  return (
    <div className="bg-[#0D131F] border border-slate-800/90 rounded-lg p-4 min-w-0 flex flex-col justify-between gap-2 transition-colors hover:border-slate-700">
      <div className="flex items-center justify-between gap-2 min-w-0">
        <span className="text-xs font-medium text-slate-400 tracking-wide truncate">{label}</span>
        {statusLabel && (
          <span className={`text-xs font-mono font-medium shrink-0 ${TONE_STATUS_CLASSES[tone]}`}>
            {statusLabel}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 min-w-0">
        <span className={`text-xl sm:text-2xl font-mono font-semibold tabular-nums tracking-tight ${TONE_VALUE_CLASSES[tone]}`}>
          {value}
        </span>
        {unit && (
          <span className="text-xs font-mono text-slate-400 uppercase whitespace-nowrap">{unit}</span>
        )}
      </div>
      {subtext && (
        <p className="text-xs text-slate-400 font-mono tabular-nums truncate">{subtext}</p>
      )}
    </div>
  );
};
