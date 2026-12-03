import React, { useState } from 'react';
import type { CctvCamera, CoastalTelemetry } from '../../lib/coastalDefenseEngine';
import type { TelemetrySnapshot } from '../../lib/energyEngine';

interface GisIntelligenceViewProps {
  coastal: CoastalTelemetry;
  energy: TelemetrySnapshot;
  cameras: CctvCamera[];
}

interface GisMarker {
  id: string;
  label: string;
  layer: 'sensor' | 'barrier' | 'camera';
  lat: string;
  lng: string;
  x: number;
  y: number;
  summary: string;
}

export const GisIntelligenceView: React.FC<GisIntelligenceViewProps> = ({
  coastal,
  energy,
  cameras,
}) => {
  const [layers, setLayers] = useState({
    sensor: true,
    risk: true,
    flood: true,
    barrier: true,
    camera: true,
  });
  const [zoom, setZoom] = useState(1);
  const [selectedMarker, setSelectedMarker] = useState<GisMarker>({
    id: 'SEN-BUOY-01',
    label: 'Offshore Hydrodynamic Buoy A',
    layer: 'sensor',
    lat: '-6.1042° S',
    lng: '106.8421° E',
    x: 155,
    y: 160,
    summary: `Wave ${coastal.waveHeightM.toFixed(2)}m · WEC ${energy.wave.activePowerKw.toFixed(0)} kW`,
  });

  const markers: GisMarker[] = [
    {
      id: 'SEN-BUOY-01',
      label: 'Offshore Hydrodynamic Buoy A',
      layer: 'sensor',
      lat: '-6.1042° S',
      lng: '106.8421° E',
      x: 155,
      y: 160,
      summary: `Wave ${coastal.waveHeightM.toFixed(2)}m · WEC ${energy.wave.activePowerKw.toFixed(0)} kW`,
    },
    {
      id: 'SEN-WL-02',
      label: 'Tide & Pressure Station North',
      layer: 'sensor',
      lat: '-6.1098° S',
      lng: '106.8510° E',
      x: 270,
      y: 120,
      summary: `Water Level ${coastal.waterLevelM.toFixed(2)}m · ${coastal.pressureHpa} hPa`,
    },
    {
      id: 'BAR-N1',
      label: 'North Seawall Gate Sector',
      layer: 'barrier',
      lat: '-6.1125° S',
      lng: '106.8634° E',
      x: 345,
      y: 145,
      summary: `Barrier: ${coastal.barrierStatus} · Strain ${coastal.structureStrainMpa} MPa`,
    },
    {
      id: 'BAR-S1',
      label: 'South Breakwater Hydraulic Lock',
      layer: 'barrier',
      lat: '-6.1240° S',
      lng: '106.8662° E',
      x: 355,
      y: 265,
      summary: `Structure Health ${coastal.structureHealthPct.toFixed(1)}%`,
    },
    {
      id: 'CAM-01',
      label: cameras[0]?.zone ?? 'North Seawall Gate 1',
      layer: 'camera',
      lat: '-6.1130° S',
      lng: '106.8680° E',
      x: 390,
      y: 130,
      summary: `CCTV ${cameras[0]?.status ?? 'Online'} · AI: ${cameras[0]?.aiDetection ?? 'Clear'}`,
    },
    {
      id: 'CAM-14',
      label: cameras[13]?.zone ?? 'Tidal Surge Basin West',
      layer: 'camera',
      lat: '-6.1210° S',
      lng: '106.8695° E',
      x: 410,
      y: 235,
      summary: `CCTV ${cameras[13]?.status ?? 'Alert'} · AI: ${cameras[13]?.aiDetection ?? 'Intrusion'}`,
    },
  ];

  const toggleLayer = (key: keyof typeof layers) =>
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            GIS Coastal Intelligence &amp; Risk Heatmap
          </h2>
          <p className="text-xs text-slate-400">
            Geospatial Coastal Sector · Bathymetric Vector Grid · Multi-Layer Defense Overlay
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['sensor', 'Sensor Layer'],
              ['risk', 'Risk Layer'],
              ['flood', 'Flood Layer'],
              ['barrier', 'Barrier Layer'],
              ['camera', 'Camera Layer'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => toggleLayer(key)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                layers[key]
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                  : 'border-slate-800 bg-[#0D131F] text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Interactive Vector GIS Canvas */}
        <section className="xl:col-span-9 bg-[#0D131F] border border-slate-800 rounded-lg p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 text-xs font-mono">
            <span className="text-slate-300">
              Datum: WGS84 · Coastal Sector Jakarta-Bay-North · Zoom {zoom.toFixed(1)}x
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(1))))}
                className="px-2.5 py-1 rounded border border-slate-700 text-slate-200 hover:border-cyan-500"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.2).toFixed(1))))}
                className="px-2.5 py-1 rounded border border-slate-700 text-slate-200 hover:border-cyan-500"
              >
                +
              </button>
            </div>
          </div>

          <div className="relative h-[420px] rounded-md border border-slate-800 bg-[#07111E] overflow-hidden">
            <svg
              viewBox="0 0 640 360"
              className="w-full h-full transition-transform duration-200"
              style={{ transform: `scale(${zoom})` }}
              aria-label="GIS Coastal Intelligence Map"
            >
              {/* Bathymetry & Land Polygons */}
              <rect x="0" y="0" width="640" height="360" fill="#071526" />
              <path
                d="M 330 0 L 640 0 L 640 360 L 345 360 Q 320 260 350 180 Q 335 90 330 0 Z"
                fill="#131D2E"
                stroke="#263449"
                strokeWidth="1.5"
              />
              {/* Lat/Lng Graticule */}
              {[90, 180, 270].map((y) => (
                <line key={y} x1="0" y1={y} x2="640" y2={y} stroke="#13263c" strokeDasharray="3 4" />
              ))}
              {[160, 320, 480].map((x) => (
                <line key={x} x1={x} y1="0" x2={x} y2="360" stroke="#13263c" strokeDasharray="3 4" />
              ))}

              {/* Flood Layer Polygon */}
              {layers.flood && (
                <path
                  d={`M 330 40 Q ${290 - coastal.waterLevelM * 12} 180 345 330 L 368 330 Q 350 180 355 40 Z`}
                  fill={coastal.waterLevelM > 3.2 ? 'rgba(244, 63, 94, 0.28)' : 'rgba(6, 182, 212, 0.22)'}
                  stroke={coastal.waterLevelM > 3.2 ? '#fb7185' : '#22d3ee'}
                  strokeDasharray="4 3"
                />
              )}

              {/* Risk Heatmap Zones (Low / Medium / High Risk) */}
              {layers.risk && (
                <g>
                  <circle cx="170" cy="175" r="78" fill="rgba(16, 185, 129, 0.14)" />
                  <circle cx="290" cy="185" r="72" fill="rgba(245, 158, 11, 0.18)" />
                  <circle
                    cx="350"
                    cy="200"
                    r={coastal.operationalRiskScore > 65 ? 74 : 52}
                    fill="rgba(244, 63, 94, 0.25)"
                  />
                </g>
              )}

              {/* Barrier Polyline */}
              {layers.barrier && (
                <path
                  d="M 332 30 Q 338 180 352 330"
                  fill="none"
                  stroke={coastal.barrierStatus === 'Raised' ? '#f43f5e' : '#38bdf8'}
                  strokeWidth="4.5"
                />
              )}

              {/* Interactive GIS Markers */}
              {markers
                .filter((m) => layers[m.layer])
                .map((m) => {
                  const color =
                    m.layer === 'sensor'
                      ? '#22d3ee'
                      : m.layer === 'barrier'
                        ? '#f59e0b'
                        : '#10b981';
                  const isSelected = selectedMarker.id === m.id;
                  return (
                    <g
                      key={m.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedMarker(m)}
                    >
                      <circle
                        cx={m.x}
                        cy={m.y}
                        r={isSelected ? 10 : 7}
                        fill={color}
                        stroke="#070B12"
                        strokeWidth="2"
                      />
                      <text
                        x={m.x + 12}
                        y={m.y + 4}
                        fill="#e2e8f0"
                        fontSize="10"
                        fontFamily="JetBrains Mono"
                      >
                        {m.id}
                      </text>
                    </g>
                  );
                })}
            </svg>
          </div>
        </section>

        {/* Heatmap Legend & Selected Asset Inspector */}
        <aside className="xl:col-span-3 flex flex-col gap-4">
          <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-3">
            <h3 className="text-sm font-semibold text-slate-100">Risk Heatmap Legend</h3>
            <div className="flex flex-col gap-2 text-xs font-mono">
              <div className="flex items-center justify-between">
                <span className="text-emerald-400">Low Risk Zone</span>
                <span className="text-slate-400">0–39</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-amber-400">Medium Risk Zone</span>
                <span className="text-slate-400">40–69</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-rose-400">High Risk Surge Zone</span>
                <span className="text-slate-400">70–100</span>
              </div>
            </div>
          </div>

          <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-2.5">
            <span className="text-[11px] font-mono uppercase text-cyan-400">
              Selected GIS Node
            </span>
            <h4 className="text-sm font-semibold text-slate-100">{selectedMarker.label}</h4>
            <p className="text-xs font-mono text-slate-400">
              {selectedMarker.lat} · {selectedMarker.lng}
            </p>
            <p className="text-xs font-mono text-slate-200 pt-1 border-t border-slate-800">
              {selectedMarker.summary}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
