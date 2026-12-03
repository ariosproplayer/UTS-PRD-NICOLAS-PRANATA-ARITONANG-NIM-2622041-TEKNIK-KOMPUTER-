import React from 'react';
import { Lock, OctagonAlert, ShieldCheck, Unlock } from 'lucide-react';
import type {
  BarrierOperationalStatus,
  CoastalTelemetry,
  CoastalThresholds,
} from '../../lib/coastalDefenseEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface BarrierControlViewProps {
  coastal: CoastalTelemetry;
  thresholds: CoastalThresholds;
  onSetBarrierStatus: (status: BarrierOperationalStatus) => void;
  onToggleLock: (locked: boolean) => void;
  onTriggerEmergencyStop: () => void;
  onClearEmergencyStop: () => void;
}

const BARRIER_STATES: BarrierOperationalStatus[] = [
  'Standby',
  'Ready',
  'Raising',
  'Raised',
  'Lowering',
  'Maintenance',
];

export const BarrierControlView: React.FC<BarrierControlViewProps> = ({
  coastal,
  thresholds,
  onSetBarrierStatus,
  onToggleLock,
  onTriggerEmergencyStop,
  onClearEmergencyStop,
}) => {
  const gateSectors = [
    { id: 'GATE-N1', name: 'North Seawall Gate 1', pressureBar: coastal.barrierStatus === 'Raised' ? 218 : 142 },
    { id: 'GATE-N2', name: 'North Seawall Gate 2', pressureBar: coastal.barrierStatus === 'Raised' ? 221 : 144 },
    { id: 'GATE-C1', name: 'Central Hydraulic Lock', pressureBar: coastal.barrierStatus === 'Raised' ? 234 : 150 },
    { id: 'GATE-S1', name: 'South Breakwater Spur', pressureBar: coastal.barrierStatus === 'Raised' ? 214 : 138 },
  ];

  const elevationPct =
    coastal.barrierStatus === 'Raised'
      ? 100
      : coastal.barrierStatus === 'Raising'
        ? 68
        : coastal.barrierStatus === 'Lowering'
          ? 34
          : coastal.barrierStatus === 'Maintenance'
            ? 15
            : 18;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Coastal Barrier Command &amp; Hydraulic Control
          </h2>
          <p className="text-xs text-slate-400">
            Automated Surge Interlocks · Hydraulic Gate Actuation · Position Safety Lock
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {BARRIER_STATES.map((st) => (
            <span
              key={st}
              className={`px-2.5 py-1 text-xs font-mono rounded border ${
                coastal.barrierStatus === st
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300 font-semibold'
                  : 'border-slate-800 text-slate-500'
              }`}
            >
              {st}
            </span>
          ))}
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <ScadaMetricCard
          label="Barrier Operational Status"
          value={coastal.barrierStatus}
          tone={
            coastal.barrierStatus === 'Raised'
              ? 'cyan'
              : coastal.barrierStatus === 'Maintenance'
                ? 'amber'
                : 'emerald'
          }
          subtext={coastal.barrierLocked ? 'Mechanical Interlock Locked' : 'Actuators Free'}
        />
        <ScadaMetricCard
          label="Gate Elevation"
          value={elevationPct}
          unit="%"
          tone="cyan"
          subtext="Hydraulic Stroke Position"
        />
        <ScadaMetricCard
          label="Water Level vs Threshold"
          value={coastal.waterLevelM.toFixed(2)}
          unit="m"
          tone={coastal.waterLevelM > thresholds.waterLevelDangerM ? 'crimson' : 'neutral'}
          subtext={`Auto-Raise > ${thresholds.waterLevelDangerM.toFixed(2)} m`}
        />
        <ScadaMetricCard
          label="AI Operational Risk"
          value={coastal.operationalRiskScore}
          unit="/ 100"
          tone={coastal.operationalRiskScore > thresholds.aiRiskAutoRaise ? 'crimson' : 'emerald'}
          subtext={`Auto-Raise > ${thresholds.aiRiskAutoRaise}`}
        />
      </div>

      {/* Operator Controls + Automation Rules */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <section className="lg:col-span-7 bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-slate-100">Manual Hydraulic Controls</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <button
              type="button"
              disabled={coastal.barrierLocked}
              onClick={() => onSetBarrierStatus('Raised')}
              className="px-4 py-3 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Raise Barrier
            </button>
            <button
              type="button"
              disabled={coastal.barrierLocked}
              onClick={() => onSetBarrierStatus('Ready')}
              className="px-4 py-3 text-xs font-medium rounded-md border border-slate-700 bg-[#0A101B] text-slate-200 hover:border-cyan-500/60 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              Lower Barrier
            </button>
            <button
              type="button"
              onClick={coastal.emergencyStopped ? onClearEmergencyStop : onTriggerEmergencyStop}
              className={`px-4 py-3 text-xs font-semibold rounded-md border transition-colors flex items-center justify-center gap-1.5 ${
                coastal.emergencyStopped
                  ? 'border-amber-500/70 bg-amber-500/15 text-amber-300'
                  : 'border-rose-500/70 bg-rose-500/20 text-rose-200 hover:bg-rose-500/30'
              }`}
            >
              <OctagonAlert className="w-4 h-4" />
              <span>{coastal.emergencyStopped ? 'Reset Emergency' : 'Emergency Stop'}</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLock(true)}
              className={`px-4 py-3 text-xs font-medium rounded-md border transition-colors flex items-center justify-center gap-1.5 ${
                coastal.barrierLocked
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-700 bg-[#0A101B] text-slate-200 hover:border-slate-500'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lock Position</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleLock(false)}
              className="px-4 py-3 text-xs font-medium rounded-md border border-slate-700 bg-[#0A101B] text-slate-200 hover:border-emerald-500/60 transition-colors flex items-center justify-center gap-1.5"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>Unlock Position</span>
            </button>
            <button
              type="button"
              disabled={coastal.barrierLocked}
              onClick={() => onSetBarrierStatus('Maintenance')}
              className="px-4 py-3 text-xs font-medium rounded-md border border-slate-700 bg-[#0A101B] text-slate-300 hover:border-amber-500/60 disabled:opacity-40 transition-colors"
            >
              Maintenance Mode
            </button>
          </div>
        </section>

        <section className="lg:col-span-5 bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Automation Rules</h3>
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex flex-col divide-y divide-slate-800/80 border-t border-slate-800 text-xs font-mono">
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300">If Water Level &gt; {thresholds.waterLevelDangerM}m -&gt; Raise Barrier</span>
              <span className={coastal.waterLevelM > thresholds.waterLevelDangerM ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>
                {coastal.waterLevelM > thresholds.waterLevelDangerM ? 'TRIGGERED' : 'Armed'}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300">If AI Risk &gt; {thresholds.aiRiskAutoRaise} -&gt; Raise Barrier</span>
              <span className={coastal.operationalRiskScore > thresholds.aiRiskAutoRaise ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>
                {coastal.operationalRiskScore > thresholds.aiRiskAutoRaise ? 'TRIGGERED' : 'Armed'}
              </span>
            </div>
            <div className="py-2.5 flex items-center justify-between gap-2">
              <span className="text-slate-300">If Emergency Triggered -&gt; Lock Barrier</span>
              <span className={coastal.emergencyStopped ? 'text-rose-400 font-semibold' : 'text-emerald-400'}>
                {coastal.emergencyStopped ? 'LOCKED' : 'Standby'}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Gate Sectors Table */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-slate-100">Seawall Hydraulic Gate Sectors</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2.5 px-5">Sector ID</th>
                <th className="py-2.5 px-5">Gate Designation</th>
                <th className="py-2.5 px-5 text-right">Hydraulic Pressure</th>
                <th className="py-2.5 px-5 text-right">Elevation</th>
                <th className="py-2.5 px-5">State</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
              {gateSectors.map((g) => (
                <tr key={g.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-5 text-cyan-300 font-semibold">{g.id}</td>
                  <td className="py-3 px-5 font-sans text-slate-200">{g.name}</td>
                  <td className="py-3 px-5 text-right text-slate-200">{g.pressureBar} bar</td>
                  <td className="py-3 px-5 text-right text-cyan-400">{elevationPct}%</td>
                  <td className="py-3 px-5 text-emerald-400">
                    {coastal.barrierStatus} {coastal.barrierLocked ? '(Locked)' : ''}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
