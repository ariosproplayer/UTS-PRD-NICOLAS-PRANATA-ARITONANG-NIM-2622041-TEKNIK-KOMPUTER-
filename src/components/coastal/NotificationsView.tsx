import React, { useState } from 'react';
import type { NotificationRule } from '../../lib/coastalDefenseEngine';

interface NotificationsViewProps {
  rules: NotificationRule[];
  onToggleChannel: (
    ruleId: string,
    channel: keyof NotificationRule['channels'],
  ) => void;
  onTriggerTestDispatch: (ruleId: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  rules,
  onToggleChannel,
  onTriggerTestDispatch,
}) => {
  const [dispatchBanner, setDispatchBanner] = useState<string | null>(null);

  const channels: Array<keyof NotificationRule['channels']> = [
    'Email',
    'Telegram',
    'WhatsApp',
    'Push',
  ];

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-lg font-semibold text-slate-100">Notification &amp; Alert Dispatch Center</h2>
        <p className="text-xs text-slate-400">
          Multi-Channel Routing: Email · Telegram · WhatsApp · Push Notification
        </p>
      </div>

      {dispatchBanner && (
        <div className="bg-emerald-500/10 border border-emerald-500/40 rounded-lg px-4 py-3 text-xs font-mono text-emerald-300">
          {dispatchBanner}
        </div>
      )}

      <section className="bg-[#0D131F] border border-slate-800 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                <th className="py-3 px-5">Alert Event</th>
                <th className="py-3 px-4 text-center">Email</th>
                <th className="py-3 px-4 text-center">Telegram</th>
                <th className="py-3 px-4 text-center">WhatsApp</th>
                <th className="py-3 px-4 text-center">Push</th>
                <th className="py-3 px-5">Last Triggered</th>
                <th className="py-3 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {rules.map((rule) => (
                <tr key={rule.id} className="hover:bg-slate-800/30">
                  <td className="py-3.5 px-5 font-semibold text-slate-100">
                    {rule.event}
                    <span className="block text-[11px] font-mono font-normal text-slate-400">
                      Delivered: {rule.deliveredCount}
                    </span>
                  </td>
                  {channels.map((ch) => (
                    <td key={ch} className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        aria-label={`Toggle ${ch} for ${rule.event}`}
                        onClick={() => onToggleChannel(rule.id, ch)}
                        className={`px-2.5 py-1 text-[11px] font-mono rounded border transition-colors ${
                          rule.channels[ch]
                            ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-300'
                            : 'border-slate-800 bg-[#070B12] text-slate-500'
                        }`}
                      >
                        {rule.channels[ch] ? 'Enabled' : 'Off'}
                      </button>
                    </td>
                  ))}
                  <td className="py-3.5 px-5 font-mono text-slate-300">{rule.lastTriggered}</td>
                  <td className="py-3.5 px-5 text-right">
                    <button
                      type="button"
                      onClick={() => {
                        onTriggerTestDispatch(rule.id);
                        setDispatchBanner(`Test alert dispatched for "${rule.event}" across active channels.`);
                      }}
                      className="px-3 py-1.5 text-xs font-medium rounded border border-slate-700 text-slate-200 hover:border-cyan-500 whitespace-nowrap"
                    >
                      Send Test
                    </button>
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
