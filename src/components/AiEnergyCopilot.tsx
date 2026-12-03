import React, { useEffect, useState } from 'react';
import { Send, X } from 'lucide-react';
import type { TelemetrySnapshot } from '../lib/energyEngine';

interface CopilotMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
}

interface AiEnergyCopilotProps {
  open: boolean;
  onClose: () => void;
  telemetry: TelemetrySnapshot;
  authToken?: string | null;
}

const PRESET_PROMPTS = [
  'Mengapa produksi energi turun?',
  'Apakah cadangan baterai cukup jika badai datang?',
  'Berikan ringkasan efisiensi inverter dan WEC saat ini.',
];

export const AiEnergyCopilot: React.FC<AiEnergyCopilotProps> = ({
  open,
  onClose,
  telemetry,
  authToken,
}) => {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sendQuestion = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || loading) return;

    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setErrorMsg(null);
    setLoading(true);

    const compactTelemetry = {
      scenario: telemetry.scenarioLabel,
      barrierGateStatus: telemetry.barrierGateStatus,
      totalGeneratedKw: telemetry.overview.totalPowerGeneratedKw,
      systemEfficiencyPct: telemetry.overview.systemEfficiencyPct,
      wave: {
        waveHeightM: telemetry.wave.waveHeightM,
        wavePeriodS: telemetry.wave.wavePeriodS,
        activePowerKw: telemetry.wave.activePowerKw,
        turbineStatus: telemetry.wave.turbineStatus,
      },
      solar: {
        irradianceWm2: telemetry.solar.irradianceWm2,
        activePowerKw: telemetry.solar.activePowerKw,
        panelTempC: telemetry.solar.panelTempC,
      },
      battery: {
        socPct: telemetry.battery.socPct,
        sohPct: telemetry.battery.sohPct,
        mode: telemetry.battery.mode,
        remainingKwh: telemetry.battery.remainingKwh,
      },
      grid: {
        frequencyHz: telemetry.grid.frequencyHz,
        outgoingPowerKw: telemetry.grid.outgoingPowerKw,
        incomingPowerKw: telemetry.grid.incomingPowerKw,
        transientDetected: telemetry.grid.transientDetected,
      },
      barrierLoadKw: telemetry.barrierAnalytics.totalLoadKw,
      equipmentHealth: telemetry.equipmentHealth.map((e) => ({
        name: e.name,
        scorePct: e.scorePct,
        status: e.status,
      })),
    };

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const res = await fetch('/api/copilot', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          question: trimmed,
          telemetryContext: compactTelemetry,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || `Request failed with status ${res.status}`);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            role: 'model',
            text: data.answer,
          },
        ]);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Network error connecting to AI Copilot.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendQuestion(input);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="AI Energy Copilot"
    >
      <div className="w-full max-w-lg bg-[#0A101B] border-l border-slate-800 h-full flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-100">AI Energy Copilot</h2>
            <p className="text-xs text-slate-400">
              Live Diagnostics · Wave, Solar, Inverter &amp; Coastal Barrier Advisor
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Energy Copilot"
            className="p-2 rounded-md border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Live Telemetry Snapshot Context */}
        <div className="px-5 py-3 bg-[#070B12] border-b border-slate-800 grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
          <div>
            <span className="text-[10px] text-slate-500 block">OUTPUT</span>
            <span className="text-cyan-400 font-semibold">
              {telemetry.overview.totalPowerGeneratedKw.toFixed(1)} kW
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">EFFICIENCY</span>
            <span className={telemetry.overview.systemEfficiencyPct < 90 ? 'text-amber-400 font-semibold' : 'text-emerald-400 font-semibold'}>
              {telemetry.overview.systemEfficiencyPct.toFixed(1)}%
            </span>
          </div>
          <div>
            <span className="text-[10px] text-slate-500 block">BESS SOC</span>
            <span className="text-emerald-400 font-semibold">
              {telemetry.battery.socPct.toFixed(1)}%
            </span>
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {messages.length === 0 && (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-slate-300 leading-relaxed">
                Tanyakan penyebab fluktuasi daya, kondisi gelombang laut, tutupan awan pada panel surya,
                atau kesiapan cadangan baterai menghadapi badai pesisir.
              </p>
              <div className="flex flex-col gap-2">
                {PRESET_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => void sendQuestion(prompt)}
                    className="text-left px-3.5 py-2.5 text-xs rounded-md border border-slate-800 bg-[#0D131F] text-slate-200 hover:border-cyan-500/50 transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg p-3.5 text-xs leading-relaxed whitespace-pre-wrap ${
                msg.role === 'user'
                  ? 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-100 self-end max-w-[88%]'
                  : 'bg-[#0D131F] border border-slate-800 text-slate-200 self-start max-w-[95%]'
              }`}
            >
              <span className="block text-[10px] font-mono uppercase text-slate-400 mb-1">
                {msg.role === 'user' ? 'Operator' : 'Energy Copilot'}
              </span>
              {msg.text}
            </div>
          ))}

          {loading && (
            <div className="bg-[#0D131F] border border-slate-800 rounded-lg p-3.5 text-xs text-slate-400 font-mono">
              Analyzing live SCADA telemetry...
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="bg-rose-500/10 border border-rose-500/40 rounded-lg p-3.5 text-xs text-rose-300"
            >
              {errorMsg}
            </div>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="p-4 border-t border-slate-800 bg-[#070B12] flex items-center gap-2">
          <label htmlFor="copilot-input" className="sr-only">
            Ask AI Energy Copilot
          </label>
          <input
            id="copilot-input"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tanya alasan produksi turun atau strategi daya..."
            className="flex-1 bg-[#0D131F] border border-slate-800 rounded-md px-3.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-3.5 py-2 rounded-md bg-cyan-500 text-slate-950 font-semibold text-xs hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Kirim</span>
          </button>
        </form>
      </div>
    </div>
  );
};
