import React, { useState } from 'react';
import type { CctvCamera, CctvDetectionType } from '../../lib/coastalDefenseEngine';

interface CctvCenterViewProps {
  cameras: CctvCamera[];
}

type LayoutCount = 1 | 4 | 6 | 9 | 16;

const LAYOUTS: Array<{ count: LayoutCount; label: string }> = [
  { count: 1, label: '1 Camera' },
  { count: 4, label: '4 Cameras' },
  { count: 6, label: '6 Cameras' },
  { count: 9, label: '9 Cameras' },
  { count: 16, label: '16 Cameras' },
];

const DETECTION_FILTERS: Array<'All' | CctvDetectionType> = [
  'All',
  'Object',
  'Boat',
  'Human',
  'Debris',
  'Intrusion',
];

export const CctvCenterView: React.FC<CctvCenterViewProps> = ({ cameras }) => {
  const [layout, setLayout] = useState<LayoutCount>(4);
  const [filter, setFilter] = useState<'All' | CctvDetectionType>('All');
  const [selectedId, setSelectedId] = useState<string>(cameras[0]?.id ?? 'CAM-01');

  const filtered =
    filter === 'All'
      ? cameras
      : cameras.filter((c) => c.aiDetection === filter);

  const visibleCameras =
    layout === 1
      ? filtered.filter((c) => c.id === selectedId).length > 0
        ? filtered.filter((c) => c.id === selectedId)
        : filtered.slice(0, 1)
      : filtered.slice(0, layout);

  const gridClass =
    layout === 1
      ? 'grid-cols-1'
      : layout === 4
        ? 'grid-cols-1 md:grid-cols-2'
        : layout === 6
          ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
          : layout === 9
            ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';

  return (
    <div className="flex flex-col gap-6 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">
            CCTV &amp; Coastal Vision AI Center
          </h2>
          <p className="text-xs text-slate-400">
            Multi-Grid Optical &amp; Thermal Surveillance · Real-Time Object, Boat, Human, Debris &amp; Intrusion AI
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0D131F] border border-slate-800 rounded-lg max-w-full">
            {LAYOUTS.map((l) => (
              <button
                key={l.count}
                type="button"
                onClick={() => setLayout(l.count)}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  layout === l.count
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* AI Detection Filter */}
      <div className="flex flex-wrap items-center gap-1.5">
        {DETECTION_FILTERS.map((df) => (
          <button
            key={df}
            type="button"
            onClick={() => setFilter(df)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
              filter === df
                ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                : 'border-slate-800 bg-[#0D131F] text-slate-400 hover:text-slate-200'
            }`}
          >
            {df === 'All' ? 'All Feeds' : `AI: ${df}`}
          </button>
        ))}
      </div>

      {visibleCameras.length === 0 ? (
        <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-10 text-center">
          <p className="text-sm text-slate-300 mb-3">
            No camera feeds match the selected AI detection filter ({filter}).
          </p>
          <button
            type="button"
            onClick={() => setFilter('All')}
            className="px-4 py-2 text-xs font-medium rounded-md bg-cyan-500 text-slate-950"
          >
            Show All Feeds
          </button>
        </div>
      ) : (
        <div className={`grid ${gridClass} gap-4`}>
          {visibleCameras.map((cam) => (
            <div
              key={cam.id}
              className={`bg-[#0D131F] border rounded-lg overflow-hidden flex flex-col ${
                cam.alertIndicator ? 'border-rose-500/60' : 'border-slate-800'
              }`}
            >
              {/* Simulated Optical/Thermal Viewport */}
              <div className="relative h-40 bg-[#060A11] border-b border-slate-800 overflow-hidden p-3 flex flex-col justify-between">
                <svg
                  viewBox="0 0 320 120"
                  className="absolute inset-0 w-full h-full opacity-75"
                  aria-hidden="true"
                >
                  {/* Horizon & sea/seawall silhouette */}
                  <rect x="0" y="0" width="320" height="68" fill="#07111e" />
                  <rect x="0" y="68" width="320" height="52" fill="#091d2e" />
                  <line x1="0" y1="68" x2="320" y2="68" stroke="#1e293b" strokeWidth="1" />
                  {/* Grid crosshair */}
                  <line x1="160" y1="10" x2="160" y2="110" stroke="#1e293b" strokeDasharray="3 3" />
                  <line x1="20" y1="60" x2="300" y2="60" stroke="#1e293b" strokeDasharray="3 3" />
                  {/* AI Bounding Box if detection active */}
                  {cam.aiDetection !== 'None' && (
                    <g>
                      <rect
                        x="185"
                        y="44"
                        width="68"
                        height="42"
                        fill="none"
                        stroke={cam.alertIndicator ? '#f43f5e' : '#22d3ee'}
                        strokeWidth="1.5"
                      />
                      <text
                        x="187"
                        y="39"
                        fill={cam.alertIndicator ? '#fb7185' : '#22d3ee'}
                        fontSize="9"
                        fontFamily="JetBrains Mono"
                      >
                        {cam.aiDetection.toUpperCase()} {cam.confidencePct}%
                      </text>
                    </g>
                  )}
                </svg>

                <div className="relative z-10 flex items-center justify-between text-[11px] font-mono">
                  <span className="bg-[#070B12]/90 px-2 py-0.5 rounded border border-slate-800 text-slate-200">
                    {cam.id} · {cam.zone}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded border bg-[#070B12]/90 ${
                      cam.status === 'Alert'
                        ? 'border-rose-500/60 text-rose-400'
                        : cam.status === 'Maintenance'
                          ? 'border-amber-500/60 text-amber-400'
                          : 'border-emerald-500/50 text-emerald-400'
                    }`}
                  >
                    {cam.status}
                  </span>
                </div>

                <div className="relative z-10 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-300 bg-[#070B12]/90 px-2 py-0.5 rounded">
                    {cam.recording ? 'REC Active' : 'REC Paused'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(cam.id);
                      setLayout(1);
                    }}
                    className="bg-[#070B12]/90 border border-slate-700 px-2 py-0.5 rounded text-cyan-300 hover:border-cyan-400"
                  >
                    Focus
                  </button>
                </div>
              </div>

              {/* Camera Metadata Footer */}
              <div className="px-4 py-3 flex items-center justify-between gap-2 text-xs font-mono">
                <div className="min-w-0">
                  <span className="text-slate-400 block text-[10px]">LAST DETECTION</span>
                  <span className="text-slate-200 truncate block">{cam.lastDetection}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-slate-400 block text-[10px]">AI CLASS</span>
                  <span className={cam.alertIndicator ? 'text-rose-400 font-semibold' : 'text-cyan-400'}>
                    {cam.aiDetection}
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
