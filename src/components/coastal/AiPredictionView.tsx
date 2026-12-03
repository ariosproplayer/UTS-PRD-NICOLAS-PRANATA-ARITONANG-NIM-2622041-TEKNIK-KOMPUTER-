import React, { useState } from 'react';
import {
  computeAiPrediction,
  type AiModelId,
  type CoastalTelemetry,
  type ForecastWindow,
} from '../../lib/coastalDefenseEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface AiPredictionViewProps {
  coastal: CoastalTelemetry;
}

const MODELS: AiModelId[] = ['LSTM', 'XGBoost', 'Random Forest'];
const HORIZONS: Array<{ id: ForecastWindow; label: string }> = [
  { id: '1H', label: '1 Hour' },
  { id: '6H', label: '6 Hours' },
  { id: '12H', label: '12 Hours' },
  { id: '24H', label: '24 Hours' },
  { id: '7D', label: '7 Days' },
];

export const AiPredictionView: React.FC<AiPredictionViewProps> = ({ coastal }) => {
  const [model, setModel] = useState<AiModelId>('LSTM');
  const [horizon, setHorizon] = useState<ForecastWindow>('24H');

  const prediction = computeAiPrediction(coastal, model, horizon);

  const buildCurve = (key: 'floodPct' | 'stormPct' | 'wavePct') =>
    prediction.timeline
      .map((pt, idx) => {
        const x = 40 + (idx / Math.max(1, prediction.timeline.length - 1)) * 520;
        const y = 160 - (pt[key] / 100) * 130;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">
            AI Threat &amp; Hydro-Meteorological Prediction
          </h2>
          <p className="text-xs text-slate-400">
            Multi-Model Ensemble Forecasting (LSTM · XGBoost · Random Forest)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
            {MODELS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModel(m)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  model === m
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
            {HORIZONS.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => setHorizon(h.id)}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  horizon === h.id
                    ? 'bg-slate-800 text-slate-100'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {h.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Prediction KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <ScadaMetricCard
          label="Flood Risk Probability"
          value={prediction.floodRiskPct.toFixed(1)}
          unit="%"
          tone={prediction.floodRiskPct >= 70 ? 'crimson' : prediction.floodRiskPct >= 45 ? 'amber' : 'emerald'}
          subtext={`Model: ${prediction.model}`}
        />
        <ScadaMetricCard
          label="Storm Risk Probability"
          value={prediction.stormRiskPct.toFixed(1)}
          unit="%"
          tone={prediction.stormRiskPct >= 70 ? 'crimson' : prediction.stormRiskPct >= 45 ? 'amber' : 'cyan'}
          subtext={`Horizon: ${horizon}`}
        />
        <ScadaMetricCard
          label="Wave Risk Probability"
          value={prediction.waveRiskPct.toFixed(1)}
          unit="%"
          tone={prediction.waveRiskPct >= 70 ? 'crimson' : 'cyan'}
          subtext={`Confidence: ${prediction.confidencePct}%`}
        />
        <ScadaMetricCard
          label="Composite Threat Score"
          value={prediction.threatScorePct.toFixed(1)}
          unit="%"
          tone={prediction.threatScorePct >= 75 ? 'crimson' : prediction.threatScorePct >= 50 ? 'amber' : 'emerald'}
          subtext="Ensemble Weighted Output"
        />
      </div>

      {/* Forecast Timeline Chart */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-slate-100">
            Forecast Timeline ({model} · {horizon})
          </h3>
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-rose-400">Flood Risk %</span>
            <span className="text-amber-400">Storm Risk %</span>
            <span className="text-cyan-400">Wave Risk %</span>
          </div>
        </div>
        <svg viewBox="0 0 600 185" className="w-full h-52" aria-label="AI Prediction Timeline Chart">
          <line x1="35" y1="160" x2="575" y2="160" stroke="#1e293b" />
          <line x1="35" y1="95" x2="575" y2="95" stroke="#0f172a" strokeDasharray="3 3" />
          <line x1="35" y1="30" x2="575" y2="30" stroke="#0f172a" strokeDasharray="3 3" />
          <polyline fill="none" stroke="#f43f5e" strokeWidth="2.5" points={buildCurve('floodPct')} />
          <polyline fill="none" stroke="#f59e0b" strokeWidth="2" points={buildCurve('stormPct')} />
          <polyline fill="none" stroke="#22d3ee" strokeWidth="2" points={buildCurve('wavePct')} />
          {prediction.timeline.map((pt, idx) => {
            const x = 40 + (idx / Math.max(1, prediction.timeline.length - 1)) * 520;
            return (
              <text key={pt.slot} x={x} y="178" textAnchor="middle" fill="#94a3b8" fontSize="11" fontFamily="JetBrains Mono">
                {pt.slot}
              </text>
            );
          })}
        </svg>
      </section>

      {/* Model Comparison Matrix */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800">
          <h3 className="text-sm font-semibold text-slate-100">Model Ensemble Cross-Check ({horizon})</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2.5 px-5">Model</th>
                <th className="py-2.5 px-5 text-right">Flood Risk</th>
                <th className="py-2.5 px-5 text-right">Storm Risk</th>
                <th className="py-2.5 px-5 text-right">Wave Risk</th>
                <th className="py-2.5 px-5 text-right">Threat Score</th>
                <th className="py-2.5 px-5 text-right">Confidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs font-mono tabular-nums">
              {MODELS.map((m) => {
                const res = computeAiPrediction(coastal, m, horizon);
                return (
                  <tr key={m} className="hover:bg-slate-800/30">
                    <td className="py-3 px-5 font-sans text-slate-100 font-semibold">{m}</td>
                    <td className="py-3 px-5 text-right text-rose-400">{res.floodRiskPct.toFixed(1)}%</td>
                    <td className="py-3 px-5 text-right text-amber-400">{res.stormRiskPct.toFixed(1)}%</td>
                    <td className="py-3 px-5 text-right text-cyan-400">{res.waveRiskPct.toFixed(1)}%</td>
                    <td className="py-3 px-5 text-right text-slate-100 font-semibold">{res.threatScorePct.toFixed(1)}%</td>
                    <td className="py-3 px-5 text-right text-emerald-400">{res.confidencePct.toFixed(1)}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
