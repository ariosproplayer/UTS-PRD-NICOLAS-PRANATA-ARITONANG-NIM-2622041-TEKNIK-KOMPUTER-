import React from 'react';
import type { EnergySubMenu, TelemetrySnapshot } from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';
import { EnergyFlowDiagram } from '../EnergyFlowDiagram';
import { DigitalTwin3DMap } from '../DigitalTwin3DMap';

interface OverviewViewProps {
  telemetry: TelemetrySnapshot;
  onNavigateSubMenu: (menu: EnergySubMenu) => void;
  barrierOverrideClosed: boolean;
  onToggleBarrierOverride: () => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  telemetry,
  onNavigateSubMenu,
  barrierOverrideClosed,
  onToggleBarrierOverride,
}) => {
  const { overview, executive, carbon, optimizerDecisions } = telemetry;

  return (
    <div className="flex flex-col gap-6 min-w-0">
      {/* Executive Command Summary */}
      <section aria-label="Executive Dashboard KPIs" className="min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              Executive Energy &amp; Defense Overview
            </h2>
            <p className="text-xs text-slate-400">
              Smart Coastal Defense · Wave &amp; Solar Microgrid · {telemetry.scenarioLabel}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onNavigateSubMenu('power_3d')}
              className="px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0"
            >
              3D Power Supply Diagnostics
            </button>
            <button
              type="button"
              onClick={onToggleBarrierOverride}
              className={`px-3.5 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                barrierOverrideClosed
                  ? 'border-rose-500/70 bg-rose-500/15 text-rose-300 hover:bg-rose-500/25'
                  : 'border-slate-700 bg-[#0D131F] text-slate-200 hover:border-cyan-500/60'
              }`}
            >
              {barrierOverrideClosed ? 'Release Barrier Lock' : 'Engage Barrier Defense'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <ScadaMetricCard
            label="Total Generated"
            value={executive.totalGeneratedEnergyKwh.toLocaleString('en-US')}
            unit="kWh"
            tone="cyan"
          />
          <ScadaMetricCard
            label="Total Consumed"
            value={executive.totalConsumedEnergyKwh.toLocaleString('en-US')}
            unit="kWh"
            tone="neutral"
          />
          <ScadaMetricCard
            label="Battery Remaining"
            value={executive.batteryRemainingKwh.toLocaleString('en-US')}
            unit="kWh"
            tone="emerald"
            subtext={`SOC ${telemetry.battery.socPct.toFixed(1)}%`}
          />
          <ScadaMetricCard
            label="Cost Savings"
            value={`$${executive.energyCostSavingsUsd.toLocaleString('en-US')}`}
            unit="/ day"
            tone="emerald"
          />
          <ScadaMetricCard
            label="Renewable Share"
            value={executive.renewableContributionPct.toFixed(1)}
            unit="%"
            tone="cyan"
          />
          <ScadaMetricCard
            label="Carbon Reduction"
            value={executive.carbonReductionTon.toFixed(2)}
            unit="Ton"
            tone="emerald"
          />
          <ScadaMetricCard
            label="Network Health"
            value={executive.networkHealthPct.toFixed(1)}
            unit="%"
            tone={executive.networkHealthPct >= 90 ? 'emerald' : 'amber'}
          />
          <ScadaMetricCard
            label="System Uptime"
            value={executive.systemUptimePct.toFixed(2)}
            unit="%"
            tone="neutral"
          />
        </div>
      </section>

      {/* Primary Visual Anchor: 3D Digital Twin + Smart Energy Optimizer */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8">
          <DigitalTwin3DMap
            telemetry={telemetry}
            onSelectSubsystem={(sub) => onNavigateSubMenu(sub)}
          />
        </div>

        <aside
          aria-label="Smart Energy Optimizer Live Decisions"
          className="xl:col-span-4 bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col justify-between gap-4"
        >
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-base font-semibold text-slate-100">Smart Energy Optimizer</h3>
              <span className="text-xs font-mono text-emerald-400">Auto Dispatch</span>
            </div>
            <p className="text-xs text-slate-400 mb-4">
              Automated SCADA routing between Wave Energy Converters, BESS, Grid, and Coastal Barrier.
            </p>

            <div className="flex flex-col divide-y divide-slate-800/80 border-t border-b border-slate-800/80">
              {optimizerDecisions.map((dec) => (
                <div key={dec.id} className="py-3 flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-200">{dec.targetNode}</span>
                    <span
                      className={`text-[11px] font-mono font-medium ${
                        dec.priority === 'Critical'
                          ? 'text-rose-400'
                          : dec.priority === 'Grid Export'
                            ? 'text-emerald-400'
                            : 'text-cyan-400'
                      }`}
                    >
                      {dec.priority} · {dec.allocatedKw.toFixed(1)} kW
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{dec.ruleCondition}</p>
                  <p className="text-[11px] font-mono text-slate-300">{dec.action}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 flex items-center justify-between gap-3 border-t border-slate-800/80">
            <div>
              <span className="text-[11px] text-slate-400 block">Green Energy Score</span>
              <span className="text-xl font-mono font-bold text-emerald-400 tabular-nums">
                {carbon.greenEnergyScore} / 100
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSubMenu('forecast')}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/60 transition-colors whitespace-nowrap shrink-0"
            >
              Open Forecast AI
            </button>
          </div>
        </aside>
      </div>

      {/* Realtime Power Telemetry KPIs */}
      <section aria-label="Energy Overview Realtime KPIs">
        <h3 className="text-base font-semibold text-slate-100 mb-3">
          Realtime Power Generation &amp; Electrical Bus
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <ScadaMetricCard
            label="Total Power Generated"
            value={overview.totalPowerGeneratedKw.toFixed(1)}
            unit="kW"
            subtext={`${overview.totalPowerGeneratedMw.toFixed(3)} MW output`}
            tone="cyan"
          />
          <ScadaMetricCard
            label="Incoming Voltage"
            value={overview.incomingVoltageV.toFixed(1)}
            unit="Volt"
            subtext="WEC & Solar DC-AC Bus"
            tone="neutral"
          />
          <ScadaMetricCard
            label="Outgoing Voltage"
            value={overview.outgoingVoltageV.toFixed(1)}
            unit="Volt"
            subtext={`${telemetry.grid.frequencyHz} Hz Synchronized`}
            tone="neutral"
          />
          <ScadaMetricCard
            label="Bus Current"
            value={overview.currentA.toFixed(1)}
            unit="Ampere"
            subtext="3-Phase RMS Load"
            tone="cyan"
          />
          <ScadaMetricCard
            label="Power Factor"
            value={overview.powerFactorPct.toFixed(1)}
            unit="%"
            subtext="Reactive Compensation Active"
            tone="emerald"
          />
          <ScadaMetricCard
            label="System Efficiency"
            value={overview.systemEfficiencyPct.toFixed(1)}
            unit="%"
            subtext={overview.systemEfficiencyPct < 90 ? 'Inverter Derating' : 'Converter Nominal'}
            tone={overview.systemEfficiencyPct < 90 ? 'amber' : 'emerald'}
          />
          <ScadaMetricCard
            label="Daily Production"
            value={overview.dailyProductionKwh.toLocaleString('en-US')}
            unit="kWh"
            subtext={`CO₂ Saved: ${carbon.co2SavedKg.toLocaleString('en-US')} kg`}
            tone="emerald"
          />
          <ScadaMetricCard
            label="Monthly Production"
            value={overview.monthlyProductionMwh.toFixed(2)}
            unit="MWh"
            subtext={`Carbon Offset: ${carbon.carbonOffsetPct.toFixed(1)}%`}
            tone="cyan"
          />
        </div>
      </section>

      {/* Realtime Energy Flow Bus */}
      <EnergyFlowDiagram
        nodes={telemetry.flowNodes}
        gridOutgoingKw={telemetry.grid.outgoingPowerKw}
        gridIncomingKw={telemetry.grid.incomingPowerKw}
        batteryMode={telemetry.battery.mode}
      />
    </div>
  );
};
