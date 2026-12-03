import React from 'react';
import {
  classifySensorRule,
  type CoastalTelemetry,
  type CoastalThresholds,
  type IncidentRecord,
  type MainModuleId,
  type ThreatLevel,
  type WallPerimeterSummary,
} from '../../lib/coastalDefenseEngine';
import type { TelemetrySnapshot } from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';
import { HumanProximityPanel } from './HumanProximityPanel';
import { useI18n } from '../../lib/i18n';

interface MainDashboardViewProps {
  coastal: CoastalTelemetry;
  energy: TelemetrySnapshot;
  thresholds: CoastalThresholds;
  incidents: IncidentRecord[];
  wallPerimeter: WallPerimeterSummary;
  wallThresholdM: number;
  onChangeWallThresholdM: (val: number) => void;
  onSimulateNearWall: () => void;
  onAcknowledgeWallAlerts: () => void;
  onNavigate: (id: MainModuleId) => void;
  onOpenPower3d: () => void;
  onRaiseBarrier: () => void;
}

const THREAT_STYLE: Record<ThreatLevel, { text: string; border: string; bg: string }> = {
  SAFE: { text: 'text-emerald-400', border: 'border-emerald-500/40', bg: 'bg-emerald-500/10' },
  WATCH: { text: 'text-cyan-400', border: 'border-cyan-500/40', bg: 'bg-cyan-500/10' },
  WARNING: { text: 'text-amber-400', border: 'border-amber-500/40', bg: 'bg-amber-500/10' },
  DANGER: { text: 'text-orange-400', border: 'border-orange-500/40', bg: 'bg-orange-500/10' },
  CRITICAL: { text: 'text-rose-400', border: 'border-rose-500/50', bg: 'bg-rose-500/15' },
};

const THREAT_LEVELS: ThreatLevel[] = ['SAFE', 'WATCH', 'WARNING', 'DANGER', 'CRITICAL'];

export const MainDashboardView: React.FC<MainDashboardViewProps> = ({
  coastal,
  energy,
  thresholds,
  incidents,
  wallPerimeter,
  wallThresholdM,
  onChangeWallThresholdM,
  onSimulateNearWall,
  onAcknowledgeWallAlerts,
  onNavigate,
  onOpenPower3d,
  onRaiseBarrier,
}) => {
  const { t } = useI18n();
  const threatStyle = THREAT_STYLE[coastal.threatLevel];
  const openIncidents = incidents.filter((i) => i.status !== 'Closed' && i.status !== 'Resolved');
  const activeAlertsCount =
    openIncidents.length +
    wallPerimeter.breachCount +
    (coastal.threatLevel === 'DANGER' || coastal.threatLevel === 'CRITICAL' ? 2 : 0) +
    (energy.wave.turbineStatus === 'Fault' ? 1 : 0);

  const waterRule = classifySensorRule(
    coastal.waterLevelM,
    thresholds.waterLevelWarningM,
    thresholds.waterLevelDangerM,
  );
  const windRule = classifySensorRule(
    coastal.windSpeedMs,
    thresholds.windWarningMs,
    thresholds.windDangerMs,
  );
  const waveRule = classifySensorRule(coastal.waveHeightM, 2.8, 4.0);

  const gaugePct = Math.min(100, Math.max(0, coastal.operationalRiskScore));
  const circumference = 2 * Math.PI * 52;
  const dashOffset = circumference - (gaugePct / 100) * circumference;

  const renderRealtimeGaugeBar = (
    label: string,
    value: string,
    unit: string,
    pct: number,
    rule: 'Safe' | 'Warning' | 'Danger',
    sublabel: string,
  ) => {
    const barClass =
      rule === 'Danger'
        ? 'bg-rose-500'
        : rule === 'Warning'
          ? 'bg-amber-500'
          : 'bg-emerald-500';
    const statusTextClass =
      rule === 'Danger'
        ? 'text-rose-400'
        : rule === 'Warning'
          ? 'text-amber-400'
          : 'text-emerald-400';

    return (
      <div className="bg-[#0B111C] border border-slate-800 rounded-lg p-4 flex flex-col gap-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400 truncate">{label}</span>
          <span className={`text-xs font-mono font-semibold shrink-0 ${statusTextClass}`}>{rule}</span>
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="text-2xl font-mono font-semibold text-slate-100 tabular-nums">{value}</span>
          <span className="text-xs font-mono text-slate-400 uppercase">{unit}</span>
        </div>
        <div className="w-full h-2 bg-slate-800 rounded-sm overflow-hidden">
          <div
            className={`h-full transition-all duration-300 ${barClass}`}
            style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
          />
        </div>
        <span className="text-[11px] font-mono text-slate-400 truncate">{sublabel}</span>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-6 min-w-0">
      {/* Top Executive Risk & Threat Command Strip */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Operational Risk Score + Threat Level */}
        <section
          aria-label="Operational Risk Score and Threat Level"
          className="xl:col-span-7 bg-[#0B111C] border border-slate-800 rounded-lg p-5 flex flex-col sm:flex-row items-center justify-between gap-6"
        >
          <div className="flex items-center gap-5">
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 128 128" className="w-32 h-32 -rotate-90" aria-label="Operational Risk Gauge">
                <circle cx="64" cy="64" r="52" fill="none" stroke="#1e293b" strokeWidth="10" />
                <circle
                  cx="64"
                  cy="64"
                  r="52"
                  fill="none"
                  stroke={
                    coastal.operationalRiskScore >= 80
                      ? '#f43f5e'
                      : coastal.operationalRiskScore >= 48
                        ? '#f59e0b'
                        : '#10b981'
                  }
                  strokeWidth="10"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-3xl font-mono font-bold text-slate-100 tabular-nums">
                  {coastal.operationalRiskScore}
                </span>
                <span className="text-[10px] font-mono text-slate-400 uppercase">/ 100 Risk</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
                Operational Risk Score &amp; Threat Level
              </span>
              <div className="flex items-center gap-3">
                <span
                  data-testid="threat-level-value"
                  className={`px-3 py-1 rounded-md border text-sm font-mono font-bold ${threatStyle.border} ${threatStyle.bg} ${threatStyle.text}`}
                >
                  {coastal.threatLevel}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Scenario: {energy.scenarioLabel}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 pt-1">
                {THREAT_LEVELS.map((lvl) => (
                  <span
                    key={lvl}
                    className={`text-[10px] font-mono px-1.5 py-0.5 rounded border whitespace-nowrap ${
                      lvl === coastal.threatLevel
                        ? `${THREAT_STYLE[lvl].border} ${THREAT_STYLE[lvl].bg} ${THREAT_STYLE[lvl].text}`
                        : 'border-slate-800 text-slate-500'
                    }`}
                  >
                    {lvl}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onRaiseBarrier}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
            >
              {t.raiseBarrier}
            </button>
            <button
              type="button"
              onClick={onOpenPower3d}
              className="px-4 py-2 text-xs font-medium rounded-md border border-cyan-500/40 bg-cyan-500/10 text-cyan-300 hover:bg-cyan-500/20 transition-colors whitespace-nowrap"
            >
              {t.inspectPower3d}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('digital_twin')}
              className="px-4 py-2 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/60 transition-colors whitespace-nowrap"
            >
              {t.navDigitalTwin}
            </button>
          </div>
        </section>

        {/* Active Alerts, Barrier Ready Status, Renewable Energy Bridge */}
        <section
          aria-label="Defense Readiness and Active Alerts"
          className="xl:col-span-5 grid grid-cols-2 gap-3"
        >
          <ScadaMetricCard
            label="Active Alerts"
            value={activeAlertsCount}
            unit="Active"
            tone={activeAlertsCount > 2 ? 'crimson' : activeAlertsCount > 0 ? 'amber' : 'emerald'}
            subtext={`${openIncidents.length} Open · ${wallPerimeter.breachCount} Wall Breach`}
          />
          <ScadaMetricCard
            label="Barrier Ready Status"
            value={coastal.barrierStatus}
            tone={
              coastal.barrierStatus === 'Raised'
                ? 'cyan'
                : coastal.barrierStatus === 'Maintenance'
                  ? 'amber'
                  : 'emerald'
            }
            subtext={coastal.barrierLocked ? 'Position Locked' : 'Automation Armed'}
          />
          <ScadaMetricCard
            label="Clean Energy Output"
            value={energy.overview.totalPowerGeneratedKw.toFixed(1)}
            unit="kW"
            tone="cyan"
            subtext={`BESS SOC ${energy.battery.socPct.toFixed(1)}%`}
          />
          <ScadaMetricCard
            label="Green Energy Score"
            value={energy.carbon.greenEnergyScore}
            unit="/ 100"
            tone="emerald"
            subtext={`CO₂ Saved ${energy.carbon.co2SavedKg} kg`}
          />
        </section>
      </div>

      {/* 5 Realtime Environmental & Structural Gauges */}
      <section aria-label="Realtime Coastal Defense Gauges">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-base font-semibold text-slate-100">
            Realtime Coastal &amp; Structural Telemetry
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('monitoring_water')}
            className="text-xs font-mono text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
          >
            Open Sensor Analytics →
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {renderRealtimeGaugeBar(
            'Water Level',
            coastal.waterLevelM.toFixed(2),
            'm',
            (coastal.waterLevelM / 5) * 100,
            waterRule,
            `Warn ${thresholds.waterLevelWarningM}m · Danger ${thresholds.waterLevelDangerM}m`,
          )}
          {renderRealtimeGaugeBar(
            'Wave Height',
            coastal.waveHeightM.toFixed(2),
            'm',
            (coastal.waveHeightM / 6) * 100,
            waveRule,
            `WEC Harvest ${coastal.waveEnergyKw.toFixed(0)} kW`,
          )}
          {renderRealtimeGaugeBar(
            'Wind Speed',
            coastal.windSpeedMs.toFixed(1),
            'm/s',
            (coastal.windSpeedMs / 32) * 100,
            windRule,
            `Pressure ${coastal.pressureHpa} hPa`,
          )}
          {renderRealtimeGaugeBar(
            'System Health',
            coastal.systemHealthPct.toFixed(1),
            '%',
            coastal.systemHealthPct,
            coastal.systemHealthPct < 85 ? 'Warning' : 'Safe',
            `Uptime ${energy.executive.systemUptimePct.toFixed(2)}%`,
          )}
          {renderRealtimeGaugeBar(
            'Structure Health',
            coastal.structureHealthPct.toFixed(1),
            '%',
            coastal.structureHealthPct,
            coastal.structureHealthPct < 88 ? 'Warning' : 'Safe',
            `Seawall Strain ${coastal.structureStrainMpa.toFixed(1)} MPa`,
          )}
        </div>
      </section>

      {/* Human Seawall Proximity Radar Detector */}
      <HumanProximityPanel
        perimeter={wallPerimeter}
        wallThresholdM={wallThresholdM}
        onChangeThresholdM={onChangeWallThresholdM}
        onSimulateNearWall={onSimulateNearWall}
        onAcknowledgeAll={onAcknowledgeWallAlerts}
      />

      {/* Bottom Split: Automation Log & Active Incident Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-5 bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Barrier &amp; Energy Automation Log
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('barrier')}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300"
            >
              Controls
            </button>
          </div>
          <div className="flex flex-col divide-y divide-slate-800/80 border-t border-slate-800">
            {coastal.automationLog.map((line, idx) => (
              <p key={idx} className="py-2.5 text-xs font-mono text-slate-300">
                {line}
              </p>
            ))}
            {energy.optimizerDecisions.map((dec) => (
              <p key={dec.id} className="py-2.5 text-xs font-mono text-emerald-300">
                Energy Optimizer: {dec.ruleCondition} ({dec.allocatedKw.toFixed(1)} kW)
              </p>
            ))}
          </div>
        </section>

        <section className="lg:col-span-7 bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Active Coastal Incidents</h3>
            <button
              type="button"
              onClick={() => onNavigate('incidents')}
              className="text-xs font-mono text-cyan-400 hover:text-cyan-300"
            >
              Manage Incidents →
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Incident</th>
                  <th className="py-2.5 px-4">Severity</th>
                  <th className="py-2.5 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs font-mono">
                {incidents.slice(0, 4).map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 text-cyan-300 font-semibold whitespace-nowrap">{inc.id}</td>
                    <td className="py-2.5 px-4 font-sans text-slate-200">{inc.title}</td>
                    <td
                      className={`py-2.5 px-4 font-semibold ${
                        inc.severity === 'Critical'
                          ? 'text-rose-400'
                          : inc.severity === 'High'
                            ? 'text-amber-400'
                            : 'text-slate-300'
                      }`}
                    >
                      {inc.severity}
                    </td>
                    <td className="py-2.5 px-4 text-slate-300">{inc.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
