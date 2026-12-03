import React from 'react';
import type { TelemetrySnapshot } from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface WaveEnergyViewProps {
  telemetry: TelemetrySnapshot;
  wecFaultSimulated: boolean;
  onToggleWecFault: () => void;
}

export const WaveEnergyView: React.FC<WaveEnergyViewProps> = ({
  telemetry,
  wecFaultSimulated,
  onToggleWecFault,
}) => {
  const { wave } = telemetry;

  // Build dynamic wave profile SVG curve from waveHeightM & wavePeriodS
  const points = Array.from({ length: 48 }, (_, i) => {
    const x = (i / 47) * 560;
    const freq = (2 * Math.PI) / Math.max(4, wave.wavePeriodS * 1.4);
    const amp = Math.min(48, wave.waveHeightM * 8.5);
    const y = 70 - Math.sin(i * freq * 0.65) * amp;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');

  const compassAngleRad = ((wave.waveDirectionDeg - 90) * Math.PI) / 180;
  const arrowX = 72 + Math.cos(compassAngleRad) * 44;
  const arrowY = 72 + Math.sin(compassAngleRad) * 44;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Wave Energy Converter (WEC) Monitoring
          </h2>
          <p className="text-xs text-slate-400">
            Offshore Floating Point-Absorber Array · Hydrodynamic Telemetry &amp; PTO Status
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
          {wecFaultSimulated ? 'Clear WEC-03 Fault' : 'Simulate Turbine Fault'}
        </button>
      </div>

      {/* Wave KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-7 gap-3">
        <ScadaMetricCard
          label="Wave Height"
          value={wave.waveHeightM.toFixed(2)}
          unit="Meters"
          tone="cyan"
        />
        <ScadaMetricCard
          label="Wave Period"
          value={wave.wavePeriodS.toFixed(1)}
          unit="Seconds"
          tone="neutral"
        />
        <ScadaMetricCard
          label="Wave Direction"
          value={`${wave.waveDirectionDeg}°`}
          unit="Azimuth"
          tone="neutral"
        />
        <ScadaMetricCard
          label="Wave Energy Potential"
          value={wave.waveEnergyPotentialKw.toFixed(1)}
          unit="kW"
          tone="cyan"
        />
        <ScadaMetricCard
          label="Energy Harvested"
          value={wave.energyHarvestedKwh.toLocaleString('en-US')}
          unit="kWh"
          tone="emerald"
        />
        <ScadaMetricCard
          label="Turbine Status"
          value={wave.turbineStatus}
          tone={
            wave.turbineStatus === 'Fault'
              ? 'crimson'
              : wave.turbineStatus === 'Standby'
                ? 'amber'
                : 'emerald'
          }
          subtext={`${wave.activePowerKw.toFixed(1)} kW Active`}
        />
        <ScadaMetricCard
          label="Generator Status"
          value={wave.generatorStatus}
          tone={wave.generatorStatus === 'Online' ? 'emerald' : 'crimson'}
          subtext="PTO Synchronous Bus"
        />
      </div>

      {/* Wave Profile Waveform + Compass Direction */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 bg-[#0D131F] border border-slate-800 rounded-lg p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h3 className="text-sm font-semibold text-slate-100">
              Real-Time Sea Surface Elevation Profile
            </h3>
            <span className="text-xs font-mono text-cyan-400 tabular-nums">
              H = {wave.waveHeightM.toFixed(2)} m · T = {wave.wavePeriodS.toFixed(1)} s
            </span>
          </div>
          <svg viewBox="0 0 560 140" className="w-full h-40 overflow-visible" aria-label="Wave Elevation Chart">
            <line x1="0" y1="70" x2="560" y2="70" stroke="#1e293b" strokeDasharray="4 4" />
            <line x1="0" y1="25" x2="560" y2="25" stroke="#0f172a" />
            <line x1="0" y1="115" x2="560" y2="115" stroke="#0f172a" />
            <polyline
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.5"
              points={points}
            />
          </svg>
        </div>

        <div className="lg:col-span-4 bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col items-center justify-between">
          <div className="w-full flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">Wave Azimuth</h3>
            <span className="text-xs font-mono text-slate-300 tabular-nums">{wave.waveDirectionDeg}° SW</span>
          </div>
          <svg viewBox="0 0 144 144" className="w-36 h-36 my-2" aria-label="Wave Direction Compass">
            <circle cx="72" cy="72" r="56" fill="#070B12" stroke="#1e293b" strokeWidth="1.5" />
            <circle cx="72" cy="72" r="36" fill="none" stroke="#1e293b" strokeDasharray="3 3" />
            <text x="72" y="13" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono">N</text>
            <text x="133" y="76" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono">E</text>
            <text x="72" y="140" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono">S</text>
            <text x="11" y="76" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono">W</text>
            <line x1="72" y1="72" x2={arrowX} y2={arrowY} stroke="#22d3ee" strokeWidth="2.5" />
            <circle cx={arrowX} cy={arrowY} r="4" fill="#22d3ee" />
            <circle cx="72" cy="72" r="4" fill="#e2e8f0" />
          </svg>
          <p className="text-xs text-slate-400 text-center">
            Primary swell vector incident on offshore WEC buoy line
          </p>
        </div>
      </div>

      {/* WEC Array Units Table */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">WEC Buoy Array Telemetry</h3>
          <span className="text-xs font-mono text-slate-400">4 Offshore Converters</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2.5 px-5">Unit ID</th>
                <th className="py-2.5 px-5">Designation</th>
                <th className="py-2.5 px-5 text-right">Buoy Heave (m)</th>
                <th className="py-2.5 px-5 text-right">PTO Speed (RPM)</th>
                <th className="py-2.5 px-5 text-right">Output (kW)</th>
                <th className="py-2.5 px-5">Turbine Status</th>
                <th className="py-2.5 px-5">Generator Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
              {wave.units.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-5 text-cyan-300 font-semibold">{u.id}</td>
                  <td className="py-3 px-5 font-sans text-slate-200">{u.name}</td>
                  <td className="py-3 px-5 text-right text-slate-200">{u.buoyHeaveM.toFixed(2)} m</td>
                  <td className="py-3 px-5 text-right text-slate-300">{u.rpm} RPM</td>
                  <td className="py-3 px-5 text-right text-cyan-400 font-semibold">{u.powerKw.toFixed(1)} kW</td>
                  <td className={`py-3 px-5 font-medium ${u.turbineStatus === 'Fault' ? 'text-rose-400' : u.turbineStatus === 'Standby' ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {u.turbineStatus}
                  </td>
                  <td className={`py-3 px-5 font-medium ${u.generatorStatus === 'Online' ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {u.generatorStatus}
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
