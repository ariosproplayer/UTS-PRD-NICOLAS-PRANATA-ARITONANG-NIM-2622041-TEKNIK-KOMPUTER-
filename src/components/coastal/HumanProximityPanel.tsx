import React, { useState } from 'react';
import { Radio, UserCheck, Volume2 } from 'lucide-react';
import type { WallPerimeterSummary } from '../../lib/coastalDefenseEngine';
import { useI18n } from '../../lib/i18n';

interface HumanProximityPanelProps {
  perimeter: WallPerimeterSummary;
  wallThresholdM: number;
  onChangeThresholdM: (val: number) => void;
  onSimulateNearWall: () => void;
  onAcknowledgeAll: () => void;
}

export const HumanProximityPanel: React.FC<HumanProximityPanelProps> = ({
  perimeter,
  wallThresholdM,
  onChangeThresholdM,
  onSimulateNearWall,
  onAcknowledgeAll,
}) => {
  const { t } = useI18n();
  const [paBroadcastNote, setPaBroadcastNote] = useState<string | null>(null);

  const handleBroadcast = () => {
    setPaBroadcastNote(t.paSentToast);
    window.setTimeout(() => setPaBroadcastNote(null), 5000);
  };

  return (
    <section
      aria-label={t.humanSensorTitle}
      className="bg-[#0B111C] border border-slate-800 rounded-lg p-5 flex flex-col gap-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
            <Radio className="w-4 h-4 text-cyan-400 shrink-0" />
            <span>{t.humanSensorTitle}</span>
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">{t.humanSensorSubtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSimulateNearWall}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 transition-colors whitespace-nowrap"
          >
            {t.simulateNearWall}
          </button>
          <button
            type="button"
            onClick={handleBroadcast}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/50 transition-colors flex items-center gap-1.5 whitespace-nowrap"
          >
            <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
            <span>{t.broadcastPa}</span>
          </button>
          {perimeter.breachCount > 0 && (
            <button
              type="button"
              onClick={onAcknowledgeAll}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>{t.clearBreaches}</span>
            </button>
          )}
        </div>
      </div>

      {paBroadcastNote && (
        <p className="text-xs font-mono text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 rounded-md px-3 py-2">
          {paBroadcastNote}
        </p>
      )}

      {/* Threshold Slider & Live Proximity KPI Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center border-y border-slate-800/80 py-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between text-xs font-mono">
            <label htmlFor="wall-buffer-slider" className="text-slate-400">
              {t.wallThresholdLabel}
            </label>
            <span className="text-cyan-400 font-semibold tabular-nums">
              {wallThresholdM.toFixed(1)} m
            </span>
          </div>
          <input
            id="wall-buffer-slider"
            type="range"
            min={3}
            max={10}
            step={0.5}
            value={wallThresholdM}
            onChange={(e) => onChangeThresholdM(Number(e.target.value))}
            className="w-full accent-cyan-400"
          />
        </div>

        <div className="flex items-center justify-between md:justify-center gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-400">{t.closestHuman}:</span>
          <span
            className={`text-base font-bold ${
              perimeter.closestDistanceM <= wallThresholdM ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {perimeter.closestDistanceM.toFixed(1)} m
          </span>
        </div>

        <div className="flex items-center justify-between md:justify-end gap-4 text-xs font-mono tabular-nums">
          <span className="text-slate-400">{t.wallBreachCount}:</span>
          <span
            className={`text-base font-bold ${
              perimeter.breachCount > 0 ? 'text-rose-400' : 'text-emerald-400'
            }`}
          >
            {perimeter.breachCount}
          </span>
        </div>
      </div>

      {/* Visual Seawall Clearance Band + Detected Human Contacts */}
      <div className="flex flex-col gap-2.5">
        {perimeter.contacts.map((contact) => {
          const pctFromWall = Math.min(100, Math.max(4, (contact.distanceToWallM / 22) * 100));
          const thresholdPct = Math.min(100, Math.max(4, (wallThresholdM / 22) * 100));
          const statusLabel =
            contact.status === 'Breach'
              ? t.statusBreach
              : contact.status === 'Caution'
                ? t.statusCaution
                : t.statusSafe;
          const statusColor =
            contact.status === 'Breach'
              ? 'text-rose-400'
              : contact.status === 'Caution'
                ? 'text-amber-400'
                : 'text-emerald-400';

          return (
            <div
              key={contact.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center py-2.5 border-b border-slate-800/60 last:border-b-0 text-xs"
            >
              <div className="lg:col-span-4 flex flex-col gap-0.5 min-w-0">
                <div className="flex items-center gap-2 font-mono">
                  <span className="text-slate-100 font-semibold">{contact.id}</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-slate-300 truncate">{contact.sensorZone}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-500">
                  {contact.sensorType} · {contact.speedMs.toFixed(1)} m/s · {contact.bearingDeg}°
                </span>
              </div>

              {/* Clearance Bar from Seawall (Left = 0m Wall Face) */}
              <div className="lg:col-span-5 flex items-center gap-3">
                <span className="text-[10px] font-mono text-slate-500 shrink-0">WALL 0m</span>
                <div className="relative flex-1 h-2.5 bg-slate-900 border border-slate-800 rounded-sm overflow-hidden">
                  {/* Danger Zone Marker */}
                  <div
                    className="absolute inset-y-0 left-0 bg-rose-500/20 border-r border-rose-400/70"
                    style={{ width: `${thresholdPct}%` }}
                  />
                  {/* Human Target Position Indicator */}
                  <div
                    className={`absolute top-0 bottom-0 w-2 rounded-xs transition-all duration-300 ${
                      contact.status === 'Breach'
                        ? 'bg-rose-500'
                        : contact.status === 'Caution'
                          ? 'bg-amber-400'
                          : 'bg-emerald-400'
                    }`}
                    style={{ left: `calc(${pctFromWall}% - 4px)` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-500 shrink-0">22m</span>
              </div>

              <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-3 font-mono tabular-nums">
                <span className="text-slate-100 font-semibold">
                  {contact.distanceToWallM.toFixed(1)} m
                </span>
                <span className={`font-semibold whitespace-nowrap ${statusColor}`}>
                  {statusLabel}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
