import React, { useState } from 'react';
import type {
  IncidentRecord,
  IncidentSeverity,
  IncidentStatus,
} from '../../lib/coastalDefenseEngine';

interface IncidentsViewProps {
  incidents: IncidentRecord[];
  onCreateIncident: (inc: Omit<IncidentRecord, 'id' | 'createdAt'>) => void;
  onUpdateStatus: (id: string, status: IncidentStatus) => void;
  onAutoGenerate: () => void;
}

const WORKFLOW_STEPS: IncidentStatus[] = [
  'Open',
  'Assigned',
  'Investigating',
  'Resolved',
  'Closed',
];

export const IncidentsView: React.FC<IncidentsViewProps> = ({
  incidents,
  onCreateIncident,
  onUpdateStatus,
  onAutoGenerate,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | IncidentStatus>('All');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<IncidentRecord['category']>('Flood Surge');
  const [location, setLocation] = useState('North Seawall Gate 1');
  const [severity, setSeverity] = useState<IncidentSeverity>('High');
  const [assignedTo, setAssignedTo] = useState('Eng. N. Pranata');

  const filtered =
    statusFilter === 'All' ? incidents : incidents.filter((i) => i.status === statusFilter);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    onCreateIncident({
      title: title.trim(),
      description: description.trim(),
      category,
      location: location.trim() || 'Sector Alpha',
      severity,
      status: 'Open',
      createdBy: 'Duty Operator',
      assignedTo: assignedTo.trim() || 'Unassigned',
    });
    setTitle('');
    setDescription('');
    setShowForm(false);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">Incident Management Center</h2>
          <p className="text-xs text-slate-400">
            Workflow: Open → Assigned → Investigating → Resolved → Closed
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onAutoGenerate}
            className="px-3.5 py-2 text-xs font-medium rounded-md border border-slate-700 bg-[#0D131F] text-slate-200 hover:border-amber-500/60 transition-colors whitespace-nowrap"
          >
            Simulate Auto-Incident
          </button>
          <button
            type="button"
            onClick={() => setShowForm((v) => !v)}
            className="px-3.5 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400 transition-colors whitespace-nowrap"
          >
            {showForm ? 'Cancel' : 'New Incident'}
          </button>
        </div>
      </div>

      {/* Create Incident Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div>
            <label htmlFor="inc-title" className="block text-xs text-slate-400 mb-1">Title</label>
            <input
              id="inc-title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Gate 2 Hydraulic Pressure Fluctuation"
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="inc-location" className="block text-xs text-slate-400 mb-1">Location</label>
            <input
              id="inc-location"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
            />
          </div>
          <div>
            <label htmlFor="inc-category" className="block text-xs text-slate-400 mb-1">Category</label>
            <select
              id="inc-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as IncidentRecord['category'])}
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
            >
              <option value="Flood Surge">Flood Surge</option>
              <option value="Barrier Hardware">Barrier Hardware</option>
              <option value="Sensor Anomaly">Sensor Anomaly</option>
              <option value="CCTV Intrusion">CCTV Intrusion</option>
              <option value="Grid Fault">Grid Fault</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="inc-severity" className="block text-xs text-slate-400 mb-1">Severity</label>
              <select
                id="inc-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as IncidentSeverity)}
                className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div>
              <label htmlFor="inc-assignee" className="block text-xs text-slate-400 mb-1">Assigned To</label>
              <input
                id="inc-assignee"
                value={assignedTo}
                onChange={(e) => setAssignedTo(e.target.value)}
                className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
              />
            </div>
          </div>
          <div className="md:col-span-2">
            <label htmlFor="inc-desc" className="block text-xs text-slate-400 mb-1">Description</label>
            <textarea
              id="inc-desc"
              required
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe observed anomaly and immediate containment step..."
              className="w-full bg-[#070B12] border border-slate-800 rounded-md px-3 py-2 text-xs text-slate-100"
            />
          </div>
          <div className="md:col-span-2 flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold rounded-md bg-cyan-500 text-slate-950 hover:bg-cyan-400"
            >
              Create Incident
            </button>
          </div>
        </form>
      )}

      {/* Workflow Filter Bar */}
      <div className="flex flex-wrap items-center gap-1.5">
        {(['All', ...WORKFLOW_STEPS] as const).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              statusFilter === st
                ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-800 bg-[#0D131F] text-slate-400 hover:text-slate-200'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Incidents Table */}
      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-4">Title &amp; Description</th>
                <th className="py-2.5 px-4">Category / Location</th>
                <th className="py-2.5 px-4">Severity</th>
                <th className="py-2.5 px-4">Created / Assigned</th>
                <th className="py-2.5 px-4">Workflow Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {filtered.map((inc) => (
                <tr key={inc.id} className="hover:bg-slate-800/30 align-top">
                  <td className="py-3 px-4 font-mono text-cyan-300 font-semibold whitespace-nowrap">
                    {inc.id}
                  </td>
                  <td className="py-3 px-4 max-w-xs">
                    <span className="font-semibold text-slate-100 block">{inc.title}</span>
                    <span className="text-slate-400 text-[11px] block mt-0.5">{inc.description}</span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    <span className="block">{inc.category}</span>
                    <span className="text-[11px] text-slate-400">{inc.location}</span>
                  </td>
                  <td
                    className={`py-3 px-4 font-mono font-semibold ${
                      inc.severity === 'Critical'
                        ? 'text-rose-400'
                        : inc.severity === 'High'
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                    }`}
                  >
                    {inc.severity}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-slate-300">
                    <span className="block">By: {inc.createdBy}</span>
                    <span className="block text-slate-400">To: {inc.assignedTo}</span>
                  </td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Status for ${inc.id}`}
                      value={inc.status}
                      onChange={(e) => onUpdateStatus(inc.id, e.target.value as IncidentStatus)}
                      className="bg-[#070B12] border border-slate-700 rounded px-2.5 py-1 text-xs font-mono text-slate-200"
                    >
                      {WORKFLOW_STEPS.map((step) => (
                        <option key={step} value={step}>{step}</option>
                      ))}
                    </select>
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
