import React, { useState } from 'react';
import {
  buildForecastSeries,
  type ForecastHorizon,
  type TelemetrySnapshot,
} from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface EnergyForecastViewProps {
  telemetry: TelemetrySnapshot;
}

export const EnergyForecastView: React.FC<EnergyForecastViewProps> = ({ telemetry }) => {
  const [horizon, setHorizon] = useState<ForecastHorizon>('daily');
  const series = buildForecastSeries(telemetry.scenario, horizon);
  const { forecastSummary, optimizerDecisions } = telemetry;

  const maxKwh = Math.max(
    ...series.flatMap((p) => [
      p.waveEnergyKwh,
      p.solarEnergyKwh,
      p.systemConsumptionKwh,
      p.reserveEnergyKwh,
    ]),
    100,
  );

  const buildLine = (key: 'waveEnergyKwh' | 'solarEnergyKwh' | 'systemConsumptionKwh' | 'reserveEnergyKwh') =>
    series
      .map((pt, idx) => {
        const x = 40 + (idx / Math.max(1, series.length - 1)) * 520;
        const y = 165 - (pt[key] / maxKwh) * 140;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">
            Energy Forecast AI &amp; Smart Optimizer
          </h2>
          <p className="text-xs text-slate-400">
            Predictive Wave &amp; Solar Harvest · Load Projection · Automated Dispatch Policy
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
          {(['daily', 'weekly', 'monthly'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizon(h)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 capitalize ${
                horizon === h
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {h} Forecast
            </button>
          ))}
        </div>
      </div>

      {/* Tomorrow Predictions */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <ScadaMetricCard
          label="Energi Gelombang Besok"
          value={forecastSummary.waveTomorrowKwh.toLocaleString('en-US')}
          unit="kWh"
          tone="cyan"
          subtext="WEC 24h Predictive Output"
        />
        <ScadaMetricCard
          label="Energi Surya Besok"
          value={forecastSummary.solarTomorrowKwh.toLocaleString('en-US')}
          unit="kWh"
          tone="amber"
          subtext="PV Cloud-Adjusted Model"
        />
        <ScadaMetricCard
          label="Konsumsi Sistem Besok"
          value={forecastSummary.consumptionTomorrowKwh.toLocaleString('en-US')}
          unit="kWh"
          tone="neutral"
          subtext="Barrier & Command Load"
        />
        <ScadaMetricCard
          label="Cadangan Energi Tersisa"
          value={forecastSummary.remainingReserveKwh.toLocaleString('en-US')}
          unit="kWh"
          tone="emerald"
          subtext={`Of ${telemetry.battery.capacityKwh} kWh Capacity`}
        />
      </div>

      {/* Forecast Multi-Series Chart */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="text-sm font-semibold text-slate-100 capitalize">
            {horizon} Multi-Source Energy Projection
          </h3>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
            <span className="text-cyan-400">Wave Harvest</span>
            <span className="text-amber-400">Solar Harvest</span>
            <span className="text-rose-400">System Consumption</span>
            <span className="text-emerald-400">Battery Reserve</span>
          </div>
        </div>

        <svg viewBox="0 0 600 195" className="w-full h-52" aria-label="Energy Forecast Chart">
          <line x1="35" y1="165" x2="575" y2="165" stroke="#1e293b" />
          <line x1="35" y1="95" x2="575" y2="95" stroke="#0f172a" strokeDasharray="3 3" />
          <line x1="35" y1="25" x2="575" y2="25" stroke="#0f172a" strokeDasharray="3 3" />

          <polyline fill="none" stroke="#22d3ee" strokeWidth="2.5" points={buildLine('waveEnergyKwh')} />
          <polyline fill="none" stroke="#f59e0b" strokeWidth="2" points={buildLine('solarEnergyKwh')} />
          <polyline fill="none" stroke="#f43f5e" strokeWidth="2" strokeDasharray="5 4" points={buildLine('systemConsumptionKwh')} />
          <polyline fill="none" stroke="#10b981" strokeWidth="2" points={buildLine('reserveEnergyKwh')} />

          {series.map((pt, idx) => {
            const x = 40 + (idx / Math.max(1, series.length - 1)) * 520;
            return (
              <text
                key={pt.label}
                x={x}
                y="185"
                textAnchor="middle"
                fill="#94a3b8"
                fontSize="11"
                fontFamily="JetBrains Mono"
              >
                {pt.label}
              </text>
            );
          })}
        </svg>
      </section>

      {/* Forecast Table + Smart Energy Optimizer Rules */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <section className="xl:col-span-7 bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800">
            <h3 className="text-sm font-semibold text-slate-100 capitalize">
              {horizon} Forecast Telemetry Table
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                  <th className="py-2.5 px-4">Interval</th>
                  <th className="py-2.5 px-4 text-right">Wave (kWh)</th>
                  <th className="py-2.5 px-4 text-right">Solar (kWh)</th>
                  <th className="py-2.5 px-4 text-right">Consumption (kWh)</th>
                  <th className="py-2.5 px-4 text-right">Reserve (kWh)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
                {series.map((pt) => (
                  <tr key={pt.label} className="hover:bg-slate-800/30">
                    <td className="py-2.5 px-4 text-slate-200">{pt.label}</td>
                    <td className="py-2.5 px-4 text-right text-cyan-400">{pt.waveEnergyKwh.toLocaleString('en-US')}</td>
                    <td className="py-2.5 px-4 text-right text-amber-400">{pt.solarEnergyKwh.toLocaleString('en-US')}</td>
                    <td className="py-2.5 px-4 text-right text-rose-400">{pt.systemConsumptionKwh.toLocaleString('en-US')}</td>
                    <td className="py-2.5 px-4 text-right text-emerald-400">{pt.reserveEnergyKwh.toLocaleString('en-US')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="xl:col-span-5 bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Smart Energy Optimizer Automated Rules
          </h3>
          <p className="text-xs text-slate-400">
            Autonomous dispatch logic evaluated every telemetry cycle.
          </p>
          <div className="flex flex-col divide-y divide-slate-800/80 border-t border-slate-800">
            {optimizerDecisions.map((dec) => (
              <div key={dec.id} className="py-3 flex flex-col gap-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-100">{dec.ruleCondition}</span>
                  <span className="font-mono text-cyan-400 tabular-nums">{dec.allocatedKw.toFixed(1)} kW</span>
                </div>
                <span className="text-xs text-slate-400">{dec.action}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
