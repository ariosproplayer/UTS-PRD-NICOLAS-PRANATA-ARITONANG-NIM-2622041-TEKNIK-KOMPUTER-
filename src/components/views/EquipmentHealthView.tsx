import React from 'react';
import type { TelemetrySnapshot } from '../../lib/energyEngine';

interface EquipmentHealthViewProps {
  telemetry: TelemetrySnapshot;
  wecFaultSimulated: boolean;
  onToggleWecFault: () => void;
}

export const EquipmentHealthView: React.FC<EquipmentHealthViewProps> = ({
  telemetry,
  wecFaultSimulated,
  onToggleWecFault,
}) => {
  const { equipmentHealth } = telemetry;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Equipment Health Center</h2>
          <p className="text-xs text-slate-400">
            Predictive Diagnostics · 0–100% Asset Integrity Scoring · Subsea &amp; Substation Hardware
          </p>
        </div>
        <button
          type="button"
          onClick={onToggleWecFault}
          className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
            wecFaultSimulated
              ? 'border-rose-500/70 bg-rose-500/15 text-rose-300'
              : 'border-slate-700 bg-[#0D131F] text-slate-200 hover:border-amber-500/60'
          }`}
        >
          {wecFaultSimulated ? 'Clear Turbine Diagnostic Fault' : 'Trigger PTO Fault Test'}
        </button>
      </div>

      {/* 7 Asset Health Score Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {equipmentHealth.map((asset) => {
          const barColor =
            asset.status === 'Critical'
              ? 'bg-rose-500'
              : asset.status === 'Advisory'
                ? 'bg-amber-500'
                : 'bg-emerald-500';
          const textColor =
            asset.status === 'Critical'
              ? 'text-rose-400'
              : asset.status === 'Advisory'
                ? 'text-amber-400'
                : 'text-emerald-400';

          return (
            <div
              key={asset.id}
              className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-100">{asset.name}</span>
                <span className={`text-xs font-mono font-semibold ${textColor}`}>
                  {asset.status}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2">
                <span className={`text-3xl font-mono font-bold tabular-nums ${textColor}`}>
                  {asset.scorePct}%
                </span>
                <span className="text-xs font-mono text-slate-400 tabular-nums">
                  Next service: {asset.nextServiceHours} h
                </span>
              </div>

              <div className="w-full h-2 bg-slate-800 rounded-sm overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${barColor}`}
                  style={{ width: `${asset.scorePct}%` }}
                />
              </div>

              <p className="text-xs font-mono text-slate-300">{asset.metricDetail}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
