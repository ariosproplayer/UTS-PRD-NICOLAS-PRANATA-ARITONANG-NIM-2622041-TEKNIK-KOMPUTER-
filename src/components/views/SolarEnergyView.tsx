import React from 'react';
import type { TelemetrySnapshot } from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface SolarEnergyViewProps {
  telemetry: TelemetrySnapshot;
}

export const SolarEnergyView: React.FC<SolarEnergyViewProps> = ({ telemetry }) => {
  const { solar } = telemetry;

  // Hourly solar generation profile scaled to current irradiance
  const scale = solar.irradianceWm2 / 850;
  const hours = ['06:00', '08:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
  const curveFactors = [0.08, 0.36, 0.78, 1.0, 0.89, 0.52, 0.12];
  const polylinePts = curveFactors
    .map((f, idx) => {
      const x = 30 + idx * 82;
      const kw = Math.min(620, f * 580 * scale);
      const y = 140 - (kw / 620) * 115;
      return `${x},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Solar Panel Center</h2>
        <p className="text-xs text-slate-400">
          Coastal Seawall Bifacial Photovoltaic Array · MPPT String Telemetry
        </p>
      </div>

      {/* Solar KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <ScadaMetricCard
          label="Solar Irradiance"
          value={solar.irradianceWm2}
          unit="W/m²"
          tone={solar.irradianceWm2 < 250 ? 'amber' : 'amber'}
          subtext={solar.irradianceWm2 < 250 ? 'Heavy Cloud Cover' : 'Clear Sky Flux'}
        />
        <ScadaMetricCard
          label="Panel Voltage"
          value={solar.panelVoltageV.toFixed(1)}
          unit="Volt"
          tone="neutral"
        />
        <ScadaMetricCard
          label="Panel Current"
          value={solar.panelCurrentA.toFixed(1)}
          unit="Ampere"
          tone="amber"
        />
        <ScadaMetricCard
          label="Energy Production"
          value={solar.energyProductionKwh.toLocaleString('en-US')}
          unit="kWh"
          tone="emerald"
          subtext={`${solar.activePowerKw.toFixed(1)} kW Instant`}
        />
        <ScadaMetricCard
          label="Solar Efficiency"
          value={solar.solarEfficiencyPct.toFixed(1)}
          unit="%"
          tone="cyan"
        />
        <ScadaMetricCard
          label="Panel Temperature"
          value={solar.panelTempC.toFixed(1)}
          unit="°C"
          tone={solar.panelTempC > 45 ? 'amber' : 'neutral'}
        />
      </div>

      {/* Solar Irradiance Curve */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h3 className="text-sm font-semibold text-slate-100">Diurnal Solar Harvest Curve</h3>
          <span className="text-xs font-mono text-amber-400 tabular-nums">
            Active Output: {solar.activePowerKw.toFixed(1)} kW
          </span>
        </div>
        <svg viewBox="0 0 560 165" className="w-full h-44" aria-label="Solar Harvest Curve">
          <line x1="25" y1="140" x2="540" y2="140" stroke="#1e293b" />
          <line x1="25" y1="82" x2="540" y2="82" stroke="#0f172a" strokeDasharray="3 3" />
          <line x1="25" y1="25" x2="540" y2="25" stroke="#0f172a" strokeDasharray="3 3" />
          <polyline fill="none" stroke="#f59e0b" strokeWidth="2.5" points={polylinePts} />
          {curveFactors.map((f, idx) => {
            const x = 30 + idx * 82;
            const kw = Math.min(620, f * 580 * scale);
            const y = 140 - (kw / 620) * 115;
            return (
              <g key={hours[idx]}>
                <circle cx={x} cy={y} r="3.5" fill="#fbbf24" />
                <text
                  x={x}
                  y="157"
                  textAnchor="middle"
                  fill="#94a3b8"
                  fontSize="10"
                  fontFamily="JetBrains Mono"
                >
                  {hours[idx]}
                </text>
              </g>
            );
          })}
        </svg>
      </section>

      {/* Solar Strings Table */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-100">PV String Combiner Telemetry</h3>
          <span className="text-xs font-mono text-slate-400">3 MPPT Sub-Arrays</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2.5 px-5">String ID</th>
                <th className="py-2.5 px-5">Array Zone</th>
                <th className="py-2.5 px-5 text-right">Voltage (V)</th>
                <th className="py-2.5 px-5 text-right">Current (A)</th>
                <th className="py-2.5 px-5 text-right">Power (kW)</th>
                <th className="py-2.5 px-5 text-right">Temp (°C)</th>
                <th className="py-2.5 px-5 text-right">Efficiency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
              {solar.strings.map((st) => (
                <tr key={st.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-5 text-amber-400 font-semibold">{st.id}</td>
                  <td className="py-3 px-5 font-sans text-slate-200">{st.name}</td>
                  <td className="py-3 px-5 text-right text-slate-200">{st.voltageV.toFixed(1)} V</td>
                  <td className="py-3 px-5 text-right text-slate-200">{st.currentA.toFixed(1)} A</td>
                  <td className="py-3 px-5 text-right text-amber-400 font-semibold">{st.powerKw.toFixed(1)} kW</td>
                  <td className="py-3 px-5 text-right text-slate-300">{st.tempC.toFixed(1)} °C</td>
                  <td className="py-3 px-5 text-right text-emerald-400">{st.efficiencyPct.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
