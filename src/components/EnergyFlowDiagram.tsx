import React from 'react';
import type { EnergyFlowNode } from '../lib/energyEngine';

interface EnergyFlowDiagramProps {
  nodes: EnergyFlowNode[];
  gridOutgoingKw: number;
  gridIncomingKw: number;
  batteryMode: 'Charging' | 'Discharging' | 'Standby';
}

const STATUS_TEXT_CLASS: Record<EnergyFlowNode['status'], string> = {
  Nominal: 'text-emerald-400',
  'High Load': 'text-cyan-400',
  Advisory: 'text-amber-400',
  Fault: 'text-rose-400',
};

const STATUS_BORDER_CLASS: Record<EnergyFlowNode['status'], string> = {
  Nominal: 'border-slate-800',
  'High Load': 'border-cyan-500/50',
  Advisory: 'border-amber-500/50',
  Fault: 'border-rose-500/60',
};

export const EnergyFlowDiagram: React.FC<EnergyFlowDiagramProps> = ({
  nodes,
  gridOutgoingKw,
  gridIncomingKw,
  batteryMode,
}) => {
  const byId = Object.fromEntries(nodes.map((n) => [n.id, n])) as Record<
    EnergyFlowNode['id'],
    EnergyFlowNode
  >;

  const renderNodeCard = (node: EnergyFlowNode, accentColor: string) => (
    <div
      key={node.id}
      className={`bg-[#0A101B] border ${STATUS_BORDER_CLASS[node.status]} rounded-lg p-3.5 flex flex-col gap-2.5 min-w-[175px]`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-100 whitespace-nowrap">{node.label}</span>
        <span className={`text-[11px] font-mono font-medium whitespace-nowrap ${STATUS_TEXT_CLASS[node.status]}`}>
          {node.status}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs font-mono tabular-nums border-t border-slate-800/80 pt-2">
        <div>
          <span className="text-slate-500 block text-[10px]">VOLTAGE</span>
          <span className="text-slate-200">{node.voltageV.toFixed(1)} V</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[10px]">CURRENT</span>
          <span className="text-slate-200">{node.currentA.toFixed(1)} A</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[10px]">POWER</span>
          <span className={accentColor}>{node.powerKw.toFixed(1)} kW</span>
        </div>
        <div>
          <span className="text-slate-500 block text-[10px]">TEMP</span>
          <span className={node.tempC > 48 ? 'text-amber-400' : 'text-slate-200'}>
            {node.tempC.toFixed(1)} °C
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <section
      aria-label="Realtime Energy Flow Visualization"
      className="bg-[#0D131F] border border-slate-800 rounded-lg p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <h3 className="text-base font-semibold text-slate-100">
            Realtime Energy Flow Bus
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Wave Generator &amp; Solar Array · Power Converter · Battery Storage · Control Center · Barrier System
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-300">
          <span>
            Grid Export: <strong className="text-emerald-400">{gridOutgoingKw.toFixed(1)} kW</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>
            Grid Import: <strong className="text-amber-400">{gridIncomingKw.toFixed(1)} kW</strong>
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>
            BESS: <strong className="text-cyan-400">{batteryMode}</strong>
          </span>
        </div>
      </div>

      {/* Desktop horizontal SCADA pipeline */}
      <div className="overflow-x-auto pb-2">
        <div className="min-w-[1040px] grid grid-cols-[1fr_44px_1fr_44px_1fr_44px_1fr_44px_1fr] items-center gap-0">
          {/* Column 1: Dual Renewable Sources */}
          <div className="flex flex-col gap-3">
            {byId.wave_gen && renderNodeCard(byId.wave_gen, 'text-cyan-400')}
            {byId.solar_gen && renderNodeCard(byId.solar_gen, 'text-amber-400')}
          </div>

          {/* Connector 1 -> 2 */}
          <svg viewBox="0 0 44 140" className="w-11 h-36 overflow-visible" aria-hidden="true">
            <path d="M 0 36 L 22 36 L 22 70 L 44 70" fill="none" stroke="#1e293b" strokeWidth="2.5" />
            <path
              d="M 0 36 L 22 36 L 22 70 L 44 70"
              fill="none"
              stroke="#06b6d4"
              strokeWidth="2.5"
              className="animate-energy-flow"
            />
            <path d="M 0 104 L 22 104 L 22 70 L 44 70" fill="none" stroke="#1e293b" strokeWidth="2.5" />
            <path
              d="M 0 104 L 22 104 L 22 70 L 44 70"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="2.5"
              className="animate-energy-flow"
            />
          </svg>

          {/* Column 2: Power Converter */}
          <div>{byId.converter && renderNodeCard(byId.converter, 'text-cyan-300')}</div>

          {/* Connector 2 -> 3 */}
          <svg viewBox="0 0 44 40" className="w-11 h-10" aria-hidden="true">
            <line x1="0" y1="20" x2="44" y2="20" stroke="#1e293b" strokeWidth="2.5" />
            <line
              x1="0"
              y1="20"
              x2="44"
              y2="20"
              stroke={batteryMode === 'Discharging' ? '#f59e0b' : '#10b981'}
              strokeWidth="2.5"
              className="animate-energy-flow"
            />
          </svg>

          {/* Column 3: Battery Storage */}
          <div>{byId.battery && renderNodeCard(byId.battery, 'text-emerald-400')}</div>

          {/* Connector 3 -> 4 */}
          <svg viewBox="0 0 44 40" className="w-11 h-10" aria-hidden="true">
            <line x1="0" y1="20" x2="44" y2="20" stroke="#1e293b" strokeWidth="2.5" />
            <line
              x1="0"
              y1="20"
              x2="44"
              y2="20"
              stroke="#06b6d4"
              strokeWidth="2.5"
              className="animate-energy-flow"
            />
          </svg>

          {/* Column 4: Control Center */}
          <div>{byId.control_center && renderNodeCard(byId.control_center, 'text-slate-100')}</div>

          {/* Connector 4 -> 5 */}
          <svg viewBox="0 0 44 40" className="w-11 h-10" aria-hidden="true">
            <line x1="0" y1="20" x2="44" y2="20" stroke="#1e293b" strokeWidth="2.5" />
            <line
              x1="0"
              y1="20"
              x2="44"
              y2="20"
              stroke={byId.barrier?.status === 'High Load' ? '#f43f5e' : '#06b6d4'}
              strokeWidth="2.5"
              className="animate-energy-flow"
            />
          </svg>

          {/* Column 5: Barrier System */}
          <div>{byId.barrier && renderNodeCard(byId.barrier, 'text-cyan-400')}</div>
        </div>
      </div>
    </section>
  );
};
