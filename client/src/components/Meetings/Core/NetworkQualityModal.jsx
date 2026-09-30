import { X, Activity, Wifi, ShieldCheck, Cpu, ArrowUpRight, ArrowDownRight } from 'lucide-react';

export default function NetworkQualityModal({
  isOpen = false,
  onClose = () => {},
  stats = {
    rtt: 38,
    packetLoss: '0.2%',
    jitter: '3 ms',
    bitrate: '1.4 Mbps',
    resolution: '1280x720',
    fps: 30,
    iceState: 'connected',
    dtlsState: 'connected',
    sfuNode: 'node-local-01'
  }
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-md animate-in fade-in duration-200 select-none">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-[#0D0F12] p-6 shadow-2xl text-white space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Activity className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Network & Media Quality Diagnostics</h2>
              <p className="text-[11px] text-slate-400">Live WebRTC transport telemetry & connection health</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quality Rating Status Banner */}
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
          <div className="flex items-center gap-3">
            <Wifi className="h-5 w-5 text-emerald-400 animate-pulse" />
            <div>
              <div className="text-xs font-bold text-emerald-300">Connection Quality: Excellent</div>
              <div className="text-[11px] text-emerald-400/80">Low latency & zero audio packet degradation</div>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300 uppercase">
            Optimal
          </span>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400 mb-1 flex items-center justify-between">
              Round Trip Time (RTT) <ArrowUpRight className="h-3 w-3 text-indigo-400" />
            </div>
            <div className="text-lg font-extrabold text-white">{stats.rtt} ms</div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400 mb-1 flex items-center justify-between">
              Packet Loss <ArrowDownRight className="h-3 w-3 text-emerald-400" />
            </div>
            <div className="text-lg font-extrabold text-white">{stats.packetLoss}</div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400 mb-1">Jitter</div>
            <div className="text-lg font-extrabold text-white">{stats.jitter}</div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400 mb-1">Target Bitrate</div>
            <div className="text-lg font-extrabold text-white">{stats.bitrate}</div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400 mb-1">Video Resolution</div>
            <div className="text-lg font-extrabold text-white">{stats.resolution}</div>
          </div>

          <div className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3.5">
            <div className="text-[11px] font-medium text-slate-400 mb-1">Framerate (FPS)</div>
            <div className="text-lg font-extrabold text-white">{stats.fps} fps</div>
          </div>
        </div>

        {/* Transport State Footer */}
        <div className="rounded-xl border border-slate-800/80 bg-slate-950 p-3.5 text-xs space-y-1.5 font-mono text-slate-300">
          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" /> ICE Transport State:
            </span>
            <span className="text-emerald-400 font-bold uppercase">{stats.iceState}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" /> DTLS Handshake:
            </span>
            <span className="text-emerald-400 font-bold uppercase">{stats.dtlsState}</span>
          </div>

          <div className="flex items-center justify-between border-t border-slate-800/80 pt-1.5 mt-1.5">
            <span className="text-slate-400 flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-indigo-400" /> SFU Worker Node:
            </span>
            <span className="text-indigo-300 font-bold">{stats.sfuNode}</span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full rounded-xl bg-slate-800 hover:bg-slate-700 py-2.5 text-xs font-semibold text-white transition"
        >
          Close Diagnostics
        </button>

      </div>
    </div>
  );
}
