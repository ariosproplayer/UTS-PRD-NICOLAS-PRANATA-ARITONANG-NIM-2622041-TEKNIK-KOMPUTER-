import React from 'react';
import type { GridFrequency, TelemetrySnapshot } from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface PowerGridViewProps {
  telemetry: TelemetrySnapshot;
  frequencyHz: GridFrequency;
  onChangeFrequency: (hz: GridFrequency) => void;
}

export const PowerGridView: React.FC<PowerGridViewProps> = ({
  telemetry,
  frequencyHz,
  onChangeFrequency,
}) => {
  const { grid } = telemetry;

  // Build 3-phase AC sine waveform visualization
  const buildPhasePath = (phaseShift: number) =>
    Array.from({ length: 64 }, (_, i) => {
      const x = (i / 63) * 560;
      const cycles = frequencyHz === 60 ? 3.2 : 2.6;
      const angle = (i / 63) * cycles * 2 * Math.PI + phaseShift;
      const sagFactor = grid.transientDetected && i > 36 && i < 44 ? 0.72 : 1;
      const y = 70 - Math.sin(angle) * 44 * sagFactor;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Power Grid Center</h2>
          <p className="text-xs text-slate-400">
            Coastal Substation Tie-Line · Bidirectional Power Quality &amp; Frequency Sync
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => onChangeFrequency(50)}
            className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              frequencyHz === 50
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            50 Hz Grid
          </button>
          <button
            type="button"
            onClick={() => onChangeFrequency(60)}
            className={`px-3 py-1.5 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              frequencyHz === 60
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            60 Hz Grid
          </button>
        </div>
      </div>

      {/* Grid KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <ScadaMetricCard
          label="Incoming Power"
          value={grid.incomingPowerKw.toFixed(1)}
          unit="kW"
          tone={grid.incomingPowerKw > 0 ? 'amber' : 'neutral'}
          subtext="Grid Import Draw"
        />
        <ScadaMetricCard
          label="Outgoing Power"
          value={grid.outgoingPowerKw.toFixed(1)}
          unit="kW"
          tone="emerald"
          subtext="Clean Export Feed"
        />
        <ScadaMetricCard
          label="Grid Stability"
          value={grid.gridStabilityPct.toFixed(1)}
          unit="%"
          tone={grid.gridStabilityPct >= 98 ? 'emerald' : 'amber'}
        />
        <ScadaMetricCard
          label="Line Frequency"
          value={grid.frequencyHz.toFixed(2)}
          unit="Hz"
          tone="cyan"
          subtext="Phase-Locked Loop"
        />
        <ScadaMetricCard
          label="Voltage Sag / Swell"
          value={`${grid.voltageSagCount} / ${grid.voltageSwellCount}`}
          unit="Events"
          tone={grid.voltageSagCount + grid.voltageSwellCount > 0 ? 'amber' : 'emerald'}
        />
        <ScadaMetricCard
          label="Transient Detection"
          value={grid.transientDetected ? 'Detected' : 'Clear'}
          tone={grid.transientDetected ? 'amber' : 'emerald'}
          subtext={`THD: ${grid.thdPct.toFixed(1)}%`}
        />
      </div>

      {/* 3-Phase Oscilloscope */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-slate-100">
            3-Phase Substation AC Waveform ({frequencyHz} Hz)
          </h3>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-cyan-400">Phase L1</span>
            <span className="text-emerald-400">Phase L2</span>
            <span className="text-amber-400">Phase L3</span>
          </div>
        </div>
        <svg viewBox="0 0 560 140" className="w-full h-40" aria-label="3-Phase Grid Sine Wave">
          <line x1="0" y1="70" x2="560" y2="70" stroke="#1e293b" strokeDasharray="4 4" />
          <polyline fill="none" stroke="#22d3ee" strokeWidth="2" points={buildPhasePath(0)} />
          <polyline fill="none" stroke="#10b981" strokeWidth="1.6" strokeOpacity="0.8" points={buildPhasePath((2 * Math.PI) / 3)} />
          <polyline fill="none" stroke="#f59e0b" strokeWidth="1.6" strokeOpacity="0.8" points={buildPhasePath((4 * Math.PI) / 3)} />
        </svg>
      </section>

      {/* Power Quality Event Log */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">
            Power Quality Analyzer (Sag · Swell · Transient Detection)
          </h3>
          <span className="text-xs font-mono text-slate-400">IEEE-519 Compliance</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2.5 px-5">Timestamp</th>
                <th className="py-2.5 px-5">Power Quality Event</th>
                <th className="py-2.5 px-5">Magnitude</th>
                <th className="py-2.5 px-5 text-right">Duration</th>
                <th className="py-2.5 px-5">Mitigation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
              {grid.qualityEvents.map((ev) => (
                <tr key={ev.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-5 text-slate-300">{ev.timestamp}</td>
                  <td className="py-3 px-5 font-sans text-slate-100 font-medium">{ev.type}</td>
                  <td className="py-3 px-5 text-amber-300">{ev.magnitude}</td>
                  <td className="py-3 px-5 text-right text-slate-300">{ev.durationMs} ms</td>
                  <td className="py-3 px-5 text-emerald-400">
                    {ev.resolved ? 'Clamped & Stabilized' : 'Active'}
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
