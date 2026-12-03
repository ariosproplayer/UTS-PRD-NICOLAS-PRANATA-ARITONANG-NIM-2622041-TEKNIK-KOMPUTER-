import React, { useState } from 'react';
import {
  buildMonitoringSeries,
  classifySensorRule,
  type CoastalTelemetry,
  type CoastalThresholds,
  type MonitoringRange,
  type SensorToneRule,
} from '../../lib/coastalDefenseEngine';

export type MonitoringSubSection = 'water' | 'waves' | 'weather' | 'structure';

interface MonitoringViewProps {
  coastal: CoastalTelemetry;
  thresholds: CoastalThresholds;
  activeSection: MonitoringSubSection;
  onChangeSection: (sec: MonitoringSubSection) => void;
}

const RANGES: Array<{ id: MonitoringRange; label: string }> = [
  { id: '1H', label: '1 Hour' },
  { id: '6H', label: '6 Hours' },
  { id: '24H', label: '24 Hours' },
  { id: '7D', label: '7 Days' },
  { id: '30D', label: '30 Days' },
];

const SECTIONS: Array<{ id: MonitoringSubSection; label: string }> = [
  { id: 'water', label: 'Water' },
  { id: 'waves', label: 'Waves' },
  { id: 'weather', label: 'Weather' },
  { id: 'structure', label: 'Structure' },
];

const RULE_TEXT_CLASS: Record<SensorToneRule, string> = {
  Safe: 'text-emerald-400',
  Warning: 'text-amber-400',
  Danger: 'text-rose-400',
};

const RULE_STROKE: Record<SensorToneRule, string> = {
  Safe: '#10b981',
  Warning: '#f59e0b',
  Danger: '#f43f5e',
};

export const MonitoringView: React.FC<MonitoringViewProps> = ({
  coastal,
  thresholds,
  activeSection,
  onChangeSection,
}) => {
  const [range, setRange] = useState<MonitoringRange>('24H');
  const series = buildMonitoringSeries(coastal, range);

  const sensorCards: Array<{
    section: MonitoringSubSection;
    name: string;
    value: string;
    unit: string;
    rule: SensorToneRule;
    thresholdNote: string;
  }> = [
    {
      section: 'water',
      name: 'Water Level',
      value: coastal.waterLevelM.toFixed(2),
      unit: 'm',
      rule: classifySensorRule(coastal.waterLevelM, thresholds.waterLevelWarningM, thresholds.waterLevelDangerM),
      thresholdNote: `Safe < ${thresholds.waterLevelWarningM}m · Danger >= ${thresholds.waterLevelDangerM}m`,
    },
    {
      section: 'waves',
      name: 'Wave Height',
      value: coastal.waveHeightM.toFixed(2),
      unit: 'm',
      rule: classifySensorRule(coastal.waveHeightM, 2.8, 4.0),
      thresholdNote: 'Safe < 2.8m · Danger >= 4.0m',
    },
    {
      section: 'waves',
      name: 'Wave Energy',
      value: coastal.waveEnergyKw.toFixed(1),
      unit: 'kW',
      rule: classifySensorRule(coastal.waveEnergyKw, 1200, 1650),
      thresholdNote: 'WEC Array Hydrokinetic Flux',
    },
    {
      section: 'weather',
      name: 'Wind Speed',
      value: coastal.windSpeedMs.toFixed(1),
      unit: 'm/s',
      rule: classifySensorRule(coastal.windSpeedMs, thresholds.windWarningMs, thresholds.windDangerMs),
      thresholdNote: `Warn >= ${thresholds.windWarningMs} m/s · Danger >= ${thresholds.windDangerMs} m/s`,
    },
    {
      section: 'weather',
      name: 'Pressure',
      value: String(coastal.pressureHpa),
      unit: 'hPa',
      rule: classifySensorRule(coastal.pressureHpa, 1002, 992, true),
      thresholdNote: 'Low Pressure Storm Indicator',
    },
    {
      section: 'weather',
      name: 'Temperature',
      value: coastal.temperatureC.toFixed(1),
      unit: '°C',
      rule: classifySensorRule(coastal.temperatureC, 33, 38),
      thresholdNote: 'Coastal Air Sensor',
    },
    {
      section: 'weather',
      name: 'Humidity',
      value: String(coastal.humidityPct),
      unit: '%',
      rule: classifySensorRule(coastal.humidityPct, 85, 95),
      thresholdNote: 'Relative Marine Humidity',
    },
    {
      section: 'weather',
      name: 'Rainfall',
      value: coastal.rainfallMmHr.toFixed(1),
      unit: 'mm/h',
      rule: classifySensorRule(coastal.rainfallMmHr, 12, 30),
      thresholdNote: 'Precipitation Intensity',
    },
    {
      section: 'structure',
      name: 'Structure Health',
      value: coastal.structureHealthPct.toFixed(1),
      unit: '%',
      rule: classifySensorRule(coastal.structureHealthPct, 90, 82, true),
      thresholdNote: `Hydrostatic Strain: ${coastal.structureStrainMpa.toFixed(1)} MPa`,
    },
  ];

  // Primary chart metric based on activeSection
  const primaryMetricKey =
    activeSection === 'water'
      ? 'waterLevelM'
      : activeSection === 'waves'
        ? 'waveHeightM'
        : activeSection === 'weather'
          ? 'windSpeedMs'
          : 'structureHealthPct';

  const primaryRule =
    activeSection === 'water'
      ? sensorCards[0].rule
      : activeSection === 'waves'
        ? sensorCards[1].rule
        : activeSection === 'weather'
          ? sensorCards[3].rule
          : sensorCards[8].rule;

  const vals = series.map((s) => s[primaryMetricKey]);
  const minVal = Math.min(...vals) * 0.85;
  const maxVal = Math.max(...vals, minVal + 0.5) * 1.08;

  const chartPoints = series
    .map((pt, idx) => {
      const x = 35 + (idx / Math.max(1, series.length - 1)) * 530;
      const y = 145 - ((pt[primaryMetricKey] - minVal) / (maxVal - minVal)) * 120;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">
            Coastal Sensor Monitoring Module
          </h2>
          <p className="text-xs text-slate-400">
            Color Rules: Green = Safe · Yellow = Warning · Red = Danger
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
            {SECTIONS.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onChangeSection(s.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeSection === s.id
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
            {RANGES.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  range === r.id
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sensor Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {sensorCards.map((card) => (
          <div
            key={card.name}
            className={`bg-[#0D131F] border rounded-lg p-4 flex flex-col justify-between gap-2 ${
              card.section === activeSection ? 'border-cyan-500/50' : 'border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400 truncate">{card.name}</span>
              <span className={`text-xs font-mono font-semibold ${RULE_TEXT_CLASS[card.rule]}`}>
                {card.rule}
              </span>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-mono font-semibold text-slate-100 tabular-nums">
                {card.value}
              </span>
              <span className="text-xs font-mono text-slate-400">{card.unit}</span>
            </div>
            <span className="text-[11px] font-mono text-slate-500 truncate">{card.thresholdNote}</span>
          </div>
        ))}
      </div>

      {/* Realtime Chart */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-slate-100 capitalize">
            {activeSection} Telemetry Trend ({range})
          </h3>
          <span className={`text-xs font-mono font-semibold ${RULE_TEXT_CLASS[primaryRule]}`}>
            Status: {primaryRule}
          </span>
        </div>
        <svg viewBox="0 0 600 175" className="w-full h-48" aria-label="Monitoring Trend Chart">
          <line x1="30" y1="145" x2="575" y2="145" stroke="#1e293b" />
          <line x1="30" y1="85" x2="575" y2="85" stroke="#0f172a" strokeDasharray="4 4" />
          <line x1="30" y1="25" x2="575" y2="25" stroke="#0f172a" strokeDasharray="4 4" />
          <polyline fill="none" stroke={RULE_STROKE[primaryRule]} strokeWidth="2.5" points={chartPoints} />
          {series.map((pt, idx) => {
            const x = 35 + (idx / Math.max(1, series.length - 1)) * 530;
            const y = 145 - ((pt[primaryMetricKey] - minVal) / (maxVal - minVal)) * 120;
            return (
              <g key={pt.label}>
                <circle cx={x} cy={y} r="3.5" fill={RULE_STROKE[primaryRule]} />
                <text x={x} y="166" textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="JetBrains Mono">
                  {pt.label}
                </text>
              </g>
            );
          })}
        </svg>
      </section>
    </div>
  );
};
