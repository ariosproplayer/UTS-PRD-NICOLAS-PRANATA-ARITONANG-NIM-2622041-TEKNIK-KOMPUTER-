import React from 'react';
import type { BatteryMode, TelemetrySnapshot } from '../../lib/energyEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface BatteryStorageViewProps {
  telemetry: TelemetrySnapshot;
  batteryModeOverride: 'auto' | BatteryMode;
  onChangeBatteryMode: (mode: 'auto' | BatteryMode) => void;
}

export const BatteryStorageView: React.FC<BatteryStorageViewProps> = ({
  telemetry,
  batteryModeOverride,
  onChangeBatteryMode,
}) => {
  const { battery } = telemetry;

  const modes: Array<{ id: 'auto' | BatteryMode; label: string }> = [
    { id: 'auto', label: 'Auto Optimizer' },
    { id: 'Charging', label: 'Force Charge' },
    { id: 'Discharging', label: 'Force Discharge' },
    { id: 'Standby', label: 'Standby' },
  ];

  // 12 BESS rack modules for visual state-of-charge matrix
  const racks = Array.from({ length: 12 }, (_, idx) => {
    const variance = ((idx % 4) - 1.5) * 0.6;
    const rackSoc = Math.max(0, Math.min(100, battery.socPct + variance));
    const rackTemp = battery.tempC + (idx % 3) * 0.4;
    return {
      id: `RACK-${String(idx + 1).padStart(2, '0')}`,
      soc: rackSoc,
      temp: rackTemp,
    };
  });

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">
            Battery Management System (BMS)
          </h2>
          <p className="text-xs text-slate-400">
            2,400 kWh Coastal LFP Reserve Bank · Thermal &amp; Cell Balancing
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
          {modes.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangeBatteryMode(m.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                batteryModeOverride === m.id
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* BMS KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <ScadaMetricCard
          label="State Of Charge (SOC)"
          value={battery.socPct.toFixed(1)}
          unit="%"
          subtext={`${battery.remainingKwh.toLocaleString('en-US')} / ${battery.capacityKwh} kWh`}
          tone={battery.socPct < 30 ? 'amber' : 'emerald'}
        />
        <ScadaMetricCard
          label="State Of Health (SOH)"
          value={battery.sohPct.toFixed(1)}
          unit="%"
          subtext={`Battery Health: ${battery.healthPct}%`}
          tone="emerald"
        />
        <ScadaMetricCard
          label="Battery Voltage"
          value={battery.voltageV.toFixed(1)}
          unit="Volt"
          subtext="DC Link Bus"
          tone="neutral"
        />
        <ScadaMetricCard
          label="Battery Current"
          value={battery.currentA.toFixed(1)}
          unit="Ampere"
          subtext={`Mode: ${battery.mode}`}
          tone="cyan"
        />
        <ScadaMetricCard
          label="Charge Rate"
          value={battery.chargeRateKw.toFixed(1)}
          unit="kW"
          tone={battery.chargeRateKw > 0 ? 'emerald' : 'neutral'}
        />
        <ScadaMetricCard
          label="Discharge Rate"
          value={battery.dischargeRateKw.toFixed(1)}
          unit="kW"
          tone={battery.dischargeRateKw > 0 ? 'amber' : 'neutral'}
        />
        <ScadaMetricCard
          label="Battery Temperature"
          value={battery.tempC.toFixed(1)}
          unit="°C"
          tone={battery.tempC > 38 ? 'amber' : 'neutral'}
        />
        <ScadaMetricCard
          label="Battery Health Score"
          value={battery.healthPct}
          unit="%"
          tone="emerald"
        />
      </div>

      {/* Rack Cell Matrix */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-slate-100">BESS Rack Balancing Matrix</h3>
          <span className="text-xs font-mono text-slate-400">12 Liquid-Cooled LFP Racks</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {racks.map((rack) => (
            <div
              key={rack.id}
              className="bg-[#080D17] border border-slate-800 rounded-md p-3 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-300 font-semibold">{rack.id}</span>
                <span className="text-emerald-400 tabular-nums">{rack.soc.toFixed(1)}%</span>
              </div>
              <div className="w-full h-2 bg-slate-800 rounded-sm overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${rack.soc}%` }}
                />
              </div>
              <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                Temp: {rack.temp.toFixed(1)} °C
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
