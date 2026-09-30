import { Signal, Activity, ArrowDownRight, ArrowUpRight, AlertTriangle, X } from 'lucide-react';

export default function NetworkQualityPopup({
  quality = 'good',
  rtt = 0,
  packetLoss = 0,
  jitter = 0,
  bitrate = 0,
  onClose,
  onOpenDetails,
}) {
  const qualityConfig = {
    good: { label: 'Excellent Connection', color: 'text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
    fair: { label: 'Fair Connection', color: 'text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/30' },
    poor: { label: 'Unstable Connection', color: 'text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/30' },
  };

  const config = qualityConfig[quality] || qualityConfig.good;

  return (
    <div className="absolute top-14 right-4 z-50 flex w-72 flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/95 p-4 text-xs text-slate-200 shadow-2xl backdrop-blur-2xl animate-scaleUp">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${config.bg} ${config.border} border`}>
            <Signal className={`h-4 w-4 ${config.color}`} />
          </div>
          <span className={`font-semibold ${config.color}`}>{config.label}</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 mt-1">
        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <Activity className="h-3 w-3 text-indigo-400" /> Latency (RTT)
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-100">{rtt} ms</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <AlertTriangle className="h-3 w-3 text-amber-400" /> Packet Loss
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-100">{packetLoss}%</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <ArrowDownRight className="h-3 w-3 text-emerald-400" /> Bitrate
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-100">{bitrate} kbps</div>
        </div>

        <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
          <div className="text-[10px] text-slate-400 flex items-center gap-1">
            <ArrowUpRight className="h-3 w-3 text-indigo-400" /> Jitter
          </div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-100">{jitter} ms</div>
        </div>
      </div>

      {quality !== 'good' && (
        <div className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-2.5 text-[11px] text-amber-300">
          Tip: Disable HD video or switch off background blur to improve connection performance.
        </div>
      )}

      {onOpenDetails && (
        <button
          onClick={onOpenDetails}
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-800 py-1.5 text-center text-xs font-semibold text-indigo-400 hover:bg-slate-700 hover:text-indigo-300 transition-colors"
        >
          View Full Diagnostics Modal →
        </button>
      )}
    </div>
  );
}