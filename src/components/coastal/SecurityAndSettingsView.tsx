import React, { useState } from 'react';
import type {
  CoastalThresholds,
  SecurityLogEntry,
} from '../../lib/coastalDefenseEngine';
import { ScadaMetricCard } from '../ScadaMetricCard';

interface SecurityCenterViewProps {
  logs: SecurityLogEntry[];
}

export const SecurityCenterView: React.FC<SecurityCenterViewProps> = ({ logs }) => {
  const [categoryFilter, setCategoryFilter] = useState<'All' | SecurityLogEntry['category']>('All');

  const filtered =
    categoryFilter === 'All' ? logs : logs.filter((l) => l.category === categoryFilter);

  const failedCount = logs.filter((l) => l.category === 'Failed Login' || l.status === 'Blocked').length;
  const flaggedCount = logs.filter((l) => l.status === 'Flagged').length;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">SOC Security &amp; Audit Center</h2>
        <p className="text-xs text-slate-400">
          Login Logs · Audit Logs · User Activity · Failed Login Attempts · Access Monitoring
        </p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <ScadaMetricCard label="Security Risk Index" value={flaggedCount > 0 ? 18 : 8} unit="/ 100" tone="emerald" />
        <ScadaMetricCard label="Suspicious Events" value={flaggedCount} unit="Events" tone={flaggedCount > 0 ? 'amber' : 'emerald'} />
        <ScadaMetricCard label="Failed Login Blocks" value={failedCount} unit="Blocked" tone="cyan" />
        <ScadaMetricCard label="Security Status" value="Hardened" tone="emerald" subtext="RBAC & MFA Enforced" />
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', 'Login', 'Audit', 'User Activity', 'Failed Login', 'Access Control'] as const).map(
          (cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-[#0D131F] text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat}
            </button>
          ),
        )}
      </div>

      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Category</th>
                <th className="py-2.5 px-4">Actor</th>
                <th className="py-2.5 px-4">Event Action</th>
                <th className="py-2.5 px-4">Source IP</th>
                <th className="py-2.5 px-4">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs font-mono">
              {filtered.map((entry) => (
                <tr key={entry.id} className="hover:bg-slate-800/30">
                  <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{entry.timestamp}</td>
                  <td className="py-3 px-4 text-cyan-300 whitespace-nowrap">{entry.category}</td>
                  <td className="py-3 px-4 text-slate-200">{entry.actor}</td>
                  <td className="py-3 px-4 font-sans text-slate-200">{entry.action}</td>
                  <td className="py-3 px-4 text-slate-400">{entry.sourceIp}</td>
                  <td
                    className={`py-3 px-4 font-semibold ${
                      entry.status === 'Blocked'
                        ? 'text-rose-400'
                        : entry.status === 'Flagged'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {entry.status}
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

interface SettingsViewProps {
  thresholds: CoastalThresholds;
  onUpdateThresholds: (next: CoastalThresholds) => void;
  onResetDefaults: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  thresholds,
  onUpdateThresholds,
  onResetDefaults,
}) => {
  return (
    <div className="flex flex-col gap-6 max-w-3xl">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Command Center Threshold Settings</h2>
        <p className="text-xs text-slate-400">
          Configure automated coastal defense triggers, water-level limits, and AI risk escalation thresholds.
        </p>
      </div>

      <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-water-warn" className="block text-xs text-slate-300 mb-1">
              Water Level Warning Threshold (m)
            </label>
            <input
              id="set-water-warn"
              type="number"
              step="0.1"
              value={thresholds.waterLevelWarningM}
              onChange={(e) =>
                onUpdateThresholds({ ...thresholds, waterLevelWarningM: Number(e.target.value) })
              }
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs font-mono text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="set-water-danger" className="block text-xs text-slate-300 mb-1">
              Water Level Auto-Raise Barrier (m)
            </label>
            <input
              id="set-water-danger"
              type="number"
              step="0.1"
              value={thresholds.waterLevelDangerM}
              onChange={(e) =>
                onUpdateThresholds({ ...thresholds, waterLevelDangerM: Number(e.target.value) })
              }
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs font-mono text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="set-ai-risk" className="block text-xs text-slate-300 mb-1">
              AI Risk Auto-Raise Threshold (0–100)
            </label>
            <input
              id="set-ai-risk"
              type="number"
              min={20}
              max={99}
              value={thresholds.aiRiskAutoRaise}
              onChange={(e) =>
                onUpdateThresholds({ ...thresholds, aiRiskAutoRaise: Number(e.target.value) })
              }
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs font-mono text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="set-wind-danger" className="block text-xs text-slate-300 mb-1">
              Wind Speed Danger Threshold (m/s)
            </label>
            <input
              id="set-wind-danger"
              type="number"
              step="0.5"
              value={thresholds.windDangerMs}
              onChange={(e) =>
                onUpdateThresholds({ ...thresholds, windDangerMs: Number(e.target.value) })
              }
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs font-mono text-slate-100"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-800">
          <button
            type="button"
            onClick={onResetDefaults}
            className="px-4 py-2 text-xs font-medium rounded-md border border-slate-700 text-slate-200 hover:border-cyan-500"
          >
            Reset Default Thresholds
          </button>
        </div>
      </div>
    </div>
  );
};
