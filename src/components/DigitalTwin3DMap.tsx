import React, { useEffect, useRef, useState } from 'react';
import type { TelemetrySnapshot } from '../lib/energyEngine';

interface DigitalTwin3DMapProps {
  telemetry: TelemetrySnapshot;
  onSelectSubsystem?: (target: 'wave' | 'solar' | 'battery' | 'grid') => void;
}

export const DigitalTwin3DMap: React.FC<DigitalTwin3DMapProps> = ({
  telemetry,
  onSelectSubsystem,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const telemetryRef = useRef<TelemetrySnapshot>(telemetry);
  const [showPowerLines, setShowPowerLines] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [cameraTilt, setCameraTilt] = useState<'isometric' | 'elevated'>('isometric');

  useEffect(() => {
    telemetryRef.current = telemetry;
  }, [telemetry]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let t = 0;
    let lastDrawTime = 0;
    const FRAME_INTERVAL_MS = 66;

    const project = (x: number, y: number, z: number, w: number, h: number) => {
      const tiltScale = cameraTilt === 'elevated' ? 0.62 : 0.48;
      const isoX = (x - y) * 0.86;
      const isoY = (x + y) * tiltScale - z;
      return {
        sx: w * 0.48 + isoX,
        sy: h * 0.44 + isoY,
      };
    };

    const drawIsoBox = (
      x: number,
      y: number,
      z: number,
      dx: number,
      dy: number,
      dz: number,
      topColor: string,
      leftColor: string,
      rightColor: string,
      strokeColor: string,
      w: number,
      h: number,
    ) => {
      const p000 = project(x, y, z, w, h);
      const p100 = project(x + dx, y, z, w, h);
      const p110 = project(x + dx, y + dy, z, w, h);
      const p010 = project(x, y + dy, z, w, h);

      const p001 = project(x, y, z + dz, w, h);
      const p101 = project(x + dx, y, z + dz, w, h);
      const p111 = project(x + dx, y + dy, z + dz, w, h);
      const p011 = project(x, y + dy, z + dz, w, h);

      // Left face
      ctx.beginPath();
      ctx.moveTo(p010.sx, p010.sy);
      ctx.lineTo(p110.sx, p110.sy);
      ctx.lineTo(p111.sx, p111.sy);
      ctx.lineTo(p011.sx, p011.sy);
      ctx.closePath();
      ctx.fillStyle = leftColor;
      ctx.fill();
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Right face
      ctx.beginPath();
      ctx.moveTo(p100.sx, p100.sy);
      ctx.lineTo(p110.sx, p110.sy);
      ctx.lineTo(p111.sx, p111.sy);
      ctx.lineTo(p101.sx, p101.sy);
      ctx.closePath();
      ctx.fillStyle = rightColor;
      ctx.fill();
      ctx.stroke();

      // Top face
      ctx.beginPath();
      ctx.moveTo(p001.sx, p001.sy);
      ctx.lineTo(p101.sx, p101.sy);
      ctx.lineTo(p111.sx, p111.sy);
      ctx.lineTo(p011.sx, p011.sy);
      ctx.closePath();
      ctx.fillStyle = topColor;
      ctx.fill();
      ctx.stroke();

      void p000;
    };

    const renderFrame = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(280, Math.floor(rect.height));

      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const snap = telemetryRef.current;
      const waveAmp = Math.min(12, snap.wave.waveHeightM * 2.1);
      const waveSpeed = 0.045 / Math.max(0.5, snap.wave.wavePeriodS / 8);

      // Background subtle grid
      ctx.fillStyle = '#080D17';
      ctx.fillRect(0, 0, width, height);

      // Ocean zone (left/front quadrant: x in [-220, 30], y in [-170, 170])
      const o1 = project(-230, -175, 0, width, height);
      const o2 = project(20, -175, 0, width, height);
      const o3 = project(20, 175, 0, width, height);
      const o4 = project(-230, 175, 0, width, height);

      const oceanGrad = ctx.createLinearGradient(o1.sx, o1.sy, o3.sx, o3.sy);
      oceanGrad.addColorStop(0, '#071B2E');
      oceanGrad.addColorStop(1, '#0B2942');
      ctx.beginPath();
      ctx.moveTo(o1.sx, o1.sy);
      ctx.lineTo(o2.sx, o2.sy);
      ctx.lineTo(o3.sx, o3.sy);
      ctx.lineTo(o4.sx, o4.sy);
      ctx.closePath();
      ctx.fillStyle = oceanGrad;
      ctx.fill();
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
      ctx.stroke();

      // Animated wave crests moving toward the coastal barrier
      for (let i = 0; i < 6; i++) {
        const phase = ((t * waveSpeed * 40 + i * 42) % 230) - 220;
        const wStart = project(phase, -165, 2, width, height);
        const wEnd = project(phase, 165, 2, width, height);
        ctx.beginPath();
        ctx.moveTo(wStart.sx, wStart.sy);
        ctx.lineTo(wEnd.sx, wEnd.sy);
        ctx.strokeStyle =
          snap.scenario === 'storm_surge'
            ? 'rgba(244, 63, 94, 0.35)'
            : 'rgba(34, 211, 238, 0.28)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      // Coastal Land Platform (x in [20, 240], y in [-175, 175])
      drawIsoBox(
        20,
        -175,
        -12,
        220,
        350,
        18,
        '#111A2B',
        '#0C1320',
        '#090E18',
        '#1E293B',
        width,
        height,
      );

      // Coastal Seawall / Dynamic Barrier Gates along x = 22
      const barrierElevation = 10 + (snap.barrierHeightPct / 100) * 34;
      const barrierColorTop = snap.barrierHeightPct > 70 ? '#F43F5E' : '#06B6D4';
      const barrierColorSide = snap.barrierHeightPct > 70 ? '#9F1239' : '#0E7490';
      for (let g = -150; g <= 100; g += 62) {
        drawIsoBox(
          18,
          g,
          6,
          14,
          50,
          barrierElevation,
          barrierColorTop,
          barrierColorSide,
          '#083344',
          'rgba(226,232,240,0.35)',
          width,
          height,
        );
      }

      // 4 Floating Wave Energy Converters (WEC Buoys)
      const wecCoords = [
        { x: -165, y: -115 },
        { x: -135, y: -35 },
        { x: -155, y: 45 },
        { x: -125, y: 120 },
      ];

      wecCoords.forEach((wc, idx) => {
        const unit = snap.wave.units[idx];
        const isFault = unit?.turbineStatus === 'Fault';
        const bobZ = 4 + Math.sin(t * 0.08 + idx * 1.1) * (waveAmp * 0.55);

        // Subsea power cable line to converter
        if (showPowerLines) {
          const fromPt = project(wc.x + 12, wc.y + 12, bobZ, width, height);
          const convPt = project(65, -20, 12, width, height);
          ctx.beginPath();
          ctx.moveTo(fromPt.sx, fromPt.sy);
          ctx.lineTo(convPt.sx, convPt.sy);
          ctx.strokeStyle = isFault ? 'rgba(244,63,94,0.45)' : 'rgba(6,182,212,0.55)';
          ctx.setLineDash([5, 5]);
          ctx.lineDashOffset = prefersReduced ? 0 : -t * 1.4;
          ctx.lineWidth = 1.6;
          ctx.stroke();
          ctx.setLineDash([]);
        }

        drawIsoBox(
          wc.x,
          wc.y,
          bobZ,
          26,
          26,
          14,
          isFault ? '#F43F5E' : '#22D3EE',
          isFault ? '#9F1239' : '#0891B2',
          isFault ? '#881337' : '#155E75',
          '#0F172A',
          width,
          height,
        );
      });

      // Substation Power Converter (x=55, y=-45)
      drawIsoBox(55, -45, 6, 48, 48, 28, '#1E293B', '#0F172A', '#172554', '#38BDF8', width, height);

      // Solar Panel Array (3 tilted rows at x=125..195, y=-130..-30)
      for (let s = 0; s < 3; s++) {
        drawIsoBox(
          135,
          -135 + s * 36,
          8,
          64,
          24,
          10,
          '#1D4ED8',
          '#1E3A8A',
          '#172554',
          '#F59E0B',
          width,
          height,
        );
      }

      // Battery Storage Bank (BESS) with SOC level bar (x=70, y=55)
      drawIsoBox(70, 55, 6, 56, 56, 30, '#0F172A', '#1E293B', '#064E3B', '#10B981', width, height);
      const socHeight = Math.max(4, (snap.battery.socPct / 100) * 26);
      drawIsoBox(76, 61, 8, 44, 44, socHeight, '#10B981', '#059669', '#047857', '#34D399', width, height);

      // Control Center Building (x=155, y=50)
      drawIsoBox(155, 50, 6, 54, 62, 42, '#334155', '#1E293B', '#0F172A', '#94A3B8', width, height);

      // Power Distribution Lines on Land
      if (showPowerLines) {
        const links: Array<{ from: [number, number, number]; to: [number, number, number]; color: string }> = [
          { from: [135, -80, 14], to: [103, -20, 20], color: '#F59E0B' }, // Solar -> Converter
          { from: [80, 3, 20], to: [95, 55, 22], color: '#10B981' }, // Converter -> Battery
          { from: [126, 80, 20], to: [155, 80, 24], color: '#06B6D4' }, // Battery -> Control Center
          { from: [79, -20, 20], to: [32, -20, 20], color: '#38BDF8' }, // Converter -> Barrier Gates
        ];
        links.forEach((l) => {
          const p1 = project(l.from[0], l.from[1], l.from[2], width, height);
          const p2 = project(l.to[0], l.to[1], l.to[2], width, height);
          ctx.beginPath();
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
          ctx.strokeStyle = l.color;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 6]);
          ctx.lineDashOffset = prefersReduced ? 0 : -t * 1.5;
          ctx.stroke();
          ctx.setLineDash([]);
        });
      }

      // Crisp floating SCADA labels
      if (showLabels) {
        const labels = [
          {
            pos: project(-150, -130, 32, width, height),
            title: `WEC Array · ${snap.wave.activePowerKw.toFixed(0)} kW`,
            color: '#22D3EE',
          },
          {
            pos: project(165, -145, 30, width, height),
            title: `Solar · ${snap.solar.activePowerKw.toFixed(0)} kW`,
            color: '#FBBF24',
          },
          {
            pos: project(75, -55, 48, width, height),
            title: `Converter · ${snap.overview.systemEfficiencyPct}%`,
            color: '#E2E8F0',
          },
          {
            pos: project(95, 118, 46, width, height),
            title: `BESS · ${snap.battery.socPct.toFixed(0)}% SOC`,
            color: '#34D399',
          },
          {
            pos: project(24, -140, barrierElevation + 10, width, height),
            title: `Barrier Gates · ${snap.barrierHeightPct}%`,
            color: snap.barrierHeightPct > 70 ? '#FB7185' : '#38BDF8',
          },
        ];

        ctx.font = '600 11px "JetBrains Mono", monospace';
        labels.forEach((lbl) => {
          const textW = ctx.measureText(lbl.title).width;
          const bx = Math.max(8, Math.min(width - textW - 18, lbl.pos.sx - textW / 2));
          const by = Math.max(18, Math.min(height - 34, lbl.pos.sy));
          ctx.fillStyle = 'rgba(7, 11, 18, 0.86)';
          ctx.strokeStyle = 'rgba(51, 65, 85, 0.9)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(bx - 6, by - 12, textW + 12, 18, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = lbl.color;
          ctx.fillText(lbl.title, bx, by + 1);
        });
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      if (lastDrawTime === 0 || now - lastDrawTime >= FRAME_INTERVAL_MS) {
        lastDrawTime = now;
        renderFrame();
        t += 1;
      }
      if (!prefersReduced) {
        rafId = requestAnimationFrame(tick);
      }
    };

    renderFrame();
    if (!prefersReduced) {
      rafId = requestAnimationFrame(tick);
    }
    return () => cancelAnimationFrame(rafId);
  }, [cameraTilt, showLabels, showPowerLines]);

  return (
    <section
      aria-label="3D Digital Twin Coastal Energy Map"
      className="bg-[#0D131F] border border-slate-800 rounded-lg p-5 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-slate-100">
            3D Coastal Digital Twin &amp; Energy Map
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Wave Energy Converters · Barrier Defense Gates · Solar Array · BESS Microgrid
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCameraTilt((c) => (c === 'isometric' ? 'elevated' : 'isometric'))}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-700 bg-[#0A101B] text-slate-200 hover:border-slate-500 transition-colors whitespace-nowrap shrink-0"
          >
            View: {cameraTilt === 'isometric' ? 'Isometric' : 'Elevated'}
          </button>
          <button
            type="button"
            onClick={() => setShowPowerLines((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showPowerLines
                ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300'
                : 'border-slate-700 bg-[#0A101B] text-slate-400'
            }`}
          >
            Power Bus
          </button>
          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
              showLabels
                ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-300'
                : 'border-slate-700 bg-[#0A101B] text-slate-400'
            }`}
          >
            Node Labels
          </button>
        </div>
      </div>

      <div className="relative w-full h-[330px] rounded-md overflow-hidden border border-slate-800/80 bg-[#080D17]">
        <canvas
          ref={canvasRef}
          data-testid="digital-twin-canvas"
          data-barrier-pct={telemetry.barrierHeightPct}
          data-scenario={telemetry.scenario}
          className="w-full h-full block"
        />
        <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
          <div className="bg-[#070B12]/90 border border-slate-800 rounded px-2.5 py-1 text-[11px] font-mono tabular-nums text-slate-300">
            Barrier Status: <strong className={telemetry.barrierHeightPct > 70 ? 'text-rose-400' : 'text-cyan-400'}>{telemetry.barrierGateStatus}</strong>
          </div>
          {onSelectSubsystem && (
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                onClick={() => onSelectSubsystem('wave')}
                className="px-2.5 py-1 text-[11px] font-mono rounded bg-[#070B12]/90 border border-slate-700 text-cyan-300 hover:border-cyan-400 whitespace-nowrap"
              >
                Inspect WEC
              </button>
              <button
                type="button"
                onClick={() => onSelectSubsystem('battery')}
                className="px-2.5 py-1 text-[11px] font-mono rounded bg-[#070B12]/90 border border-slate-700 text-emerald-300 hover:border-emerald-400 whitespace-nowrap"
              >
                Inspect BESS
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
