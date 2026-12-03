import React, { useState } from 'react';
import {
  buildReportCsv,
  type CoastalTelemetry,
  type IncidentRecord,
} from '../../lib/coastalDefenseEngine';
import type { TelemetrySnapshot } from '../../lib/energyEngine';

interface ReportsViewProps {
  coastal: CoastalTelemetry;
  energy: TelemetrySnapshot;
  incidents: IncidentRecord[];
}

type ReportPeriod = 'Daily' | 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';

const PERIODS: ReportPeriod[] = ['Daily', 'Weekly', 'Monthly', 'Quarterly', 'Yearly'];

export const ReportsView: React.FC<ReportsViewProps> = ({
  coastal,
  energy,
  incidents,
}) => {
  const [period, setPeriod] = useState<ReportPeriod>('Daily');
  const [lastExported, setLastExported] = useState<string | null>(null);

  const downloadFile = (format: 'CSV' | 'Excel' | 'PDF') => {
    if (format === 'PDF') {
      setLastExported(`Generated ${period} Executive PDF Briefing (${new Date().toLocaleTimeString()})`);
      window.print();
      return;
    }

    const csv = buildReportCsv({ period, coastal, energy, incidents });
    const ext = format === 'Excel' ? 'xls' : 'csv';
    const mime = format === 'Excel' ? 'application/vnd.ms-excel' : 'text/csv;charset=utf-8;';
    const blob = new Blob([csv], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stormx_nexus_${period.toLowerCase()}_report.${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setLastExported(`Exported ${period} ${format} Report`);
  };

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">Enterprise Report Generator</h2>
          <p className="text-xs text-slate-400">
            Formats: PDF · Excel · CSV | Horizons: Daily · Weekly · Monthly · Quarterly · Yearly
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                period === p
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      {/* Export Action Strip */}
      <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">{period} Operational Report Package</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Includes Sensor Summary, Risk Analysis, Incident Summary, Barrier Activity &amp; Maintenance Logs
          </p>
          {lastExported && (
            <p className="text-xs font-mono text-emerald-400 mt-1.5">{lastExported}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => downloadFile('PDF')}
            className="px-4 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 whitespace-nowrap"
          >
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => downloadFile('Excel')}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-emerald-500/60 whitespace-nowrap"
          >
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => downloadFile('CSV')}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500/60 whitespace-nowrap"
          >
            Export CSV
          </button>
        </div>
      </div>

      {/* Live Report Preview Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
          <h4 className="text-sm font-semibold text-slate-100 mb-3">01. Sensor Summary &amp; Risk Analysis</h4>
          <dl className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            <dt className="text-slate-400">Water Level</dt>
            <dd className="text-right text-slate-100">{coastal.waterLevelM.toFixed(2)} m</dd>
            <dt className="text-slate-400">Wave Height</dt>
            <dd className="text-right text-slate-100">{coastal.waveHeightM.toFixed(2)} m</dd>
            <dt className="text-slate-400">Wind Speed</dt>
            <dd className="text-right text-slate-100">{coastal.windSpeedMs.toFixed(1)} m/s</dd>
            <dt className="text-slate-400">Operational Risk Score</dt>
            <dd className="text-right text-cyan-400">{coastal.operationalRiskScore} / 100 ({coastal.threatLevel})</dd>
          </dl>
        </div>

        <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-5">
          <h4 className="text-sm font-semibold text-slate-100 mb-3">02. Barrier Activity &amp; Maintenance Logs</h4>
          <dl className="grid grid-cols-2 gap-2 text-xs font-mono tabular-nums">
            <dt className="text-slate-400">Barrier Status</dt>
            <dd className="text-right text-cyan-400">{coastal.barrierStatus}</dd>
            <dt className="text-slate-400">Structure Integrity</dt>
            <dd className="text-right text-emerald-400">{coastal.structureHealthPct.toFixed(1)}%</dd>
            <dt className="text-slate-400">Renewable Yield</dt>
            <dd className="text-right text-emerald-400">{energy.overview.dailyProductionKwh.toLocaleString('en-US')} kWh</dd>
            <dt className="text-slate-400">Recorded Incidents</dt>
            <dd className="text-right text-slate-100">{incidents.length} Entries</dd>
          </dl>
        </div>
      </div>
    </div>
  );
};
