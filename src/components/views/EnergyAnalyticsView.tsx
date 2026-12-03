import React from 'react';
import type { TelemetrySnapshot } from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface EnergyAnalyticsViewProps {
  telemetry: TelemetrySnapshot;
}

export const EnergyAnalyticsView: React.FC<EnergyAnalyticsViewProps> = ({ telemetry }) => {
  const { barrierAnalytics, carbon } = telemetry;
  const maxHourly = Math.max(...barrierAnalytics.subsystems.map((s) => s.perHourKwh), 1);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">
          Barrier Energy Analytics &amp; Carbon Impact Center
        </h2>
        <p className="text-xs text-slate-400">
          Subsystem Consumption Breakdown (Hourly / Daily / Monthly) · Decarbonization Telemetry
        </p>
      </div>

      {/* Carbon Impact Center */}
      <section aria-label="Carbon Impact Center">
        <h3 className="text-sm font-semibold text-slate-100 mb-3">Carbon Impact Center</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <ScadaMetricCard
            label="CO₂ Saved (Daily)"
            value={carbon.co2SavedKg.toLocaleString('en-US')}
            unit="Kg"
            tone="emerald"
          />
          <ScadaMetricCard
            label="CO₂ Saved (Monthly)"
            value={carbon.co2SavedTon.toFixed(2)}
            unit="Ton"
            tone="emerald"
          />
          <ScadaMetricCard
            label="Renewable Contribution"
            value={carbon.renewableContributionPct.toFixed(1)}
            unit="%"
            tone="cyan"
          />
          <ScadaMetricCard
            label="Carbon Offset"
            value={carbon.carbonOffsetPct.toFixed(1)}
            unit="%"
            tone="emerald"
          />
          <ScadaMetricCard
            label="Green Energy Score"
            value={carbon.greenEnergyScore}
            unit="/ 100"
            tone="emerald"
            subtext="Executive ESG Index"
          />
        </div>
      </section>

      {/* Barrier Consumption Summary KPIs */}
      <section aria-label="Barrier System Consumption Summary">
        <h3 className="text-sm font-semibold text-slate-100 mb-3">
          Coastal Defense Load Summary
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <ScadaMetricCard
            label="Consumption per Hour"
            value={barrierAnalytics.perHourKwh.toFixed(1)}
            unit="kWh / h"
            tone="cyan"
            subtext={`Instant Draw: ${barrierAnalytics.totalLoadKw.toFixed(1)} kW`}
          />
          <ScadaMetricCard
            label="Daily Consumption"
            value={barrierAnalytics.dailyKwh.toLocaleString('en-US')}
            unit="kWh / day"
            tone="neutral"
          />
          <ScadaMetricCard
            label="Monthly Consumption"
            value={barrierAnalytics.monthlyMwh.toFixed(2)}
            unit="MWh / mo"
            tone="neutral"
          />
        </div>
      </section>

      {/* Subsystem Distribution + Detailed Table */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-5 bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-slate-100">
            Load Share by Defense Subsystem
          </h3>
          <div className="flex flex-col gap-3">
            {barrierAnalytics.subsystems.map((sub) => {
              const pctWidth = Math.max(6, (sub.perHourKwh / maxHourly) * 100);
              return (
                <div key={sub.id} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">{sub.name}</span>
                    <span className="font-mono tabular-nums text-cyan-400">
                      {sub.perHourKwh.toFixed(1)} kWh/h
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-800 rounded-sm overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        sub.priority === 'Critical' ? 'bg-rose-500' : 'bg-cyan-500'
                      }`}
                      style={{ width: `${pctWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-7 bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-100">
              Barrier Energy Consumption Ledger
            </h3>
            <span className="text-xs font-mono text-slate-400">6 Active Subsystems</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                  <th className="py-2.5 px-5">Subsystem</th>
                  <th className="py-2.5 px-5">Priority</th>
                  <th className="py-2.5 px-5 text-right">Per Hour (kWh)</th>
                  <th className="py-2.5 px-5 text-right">Daily (kWh)</th>
                  <th className="py-2.5 px-5 text-right">Monthly (MWh)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
                {barrierAnalytics.subsystems.map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-800/30">
                    <td className="py-3 px-5 font-sans text-slate-100 font-medium">{sub.name}</td>
                    <td
                      className={`py-3 px-5 font-medium ${
                        sub.priority === 'Critical'
                          ? 'text-rose-400'
                          : sub.priority === 'Essential'
                            ? 'text-cyan-400'
                            : 'text-slate-300'
                      }`}
                    >
                      {sub.priority}
                    </td>
                    <td className="py-3 px-5 text-right text-cyan-300">{sub.perHourKwh.toFixed(1)}</td>
                    <td className="py-3 px-5 text-right text-slate-200">{sub.dailyKwh.toLocaleString('en-US')}</td>
                    <td className="py-3 px-5 text-right text-slate-300">{sub.monthlyMwh.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
