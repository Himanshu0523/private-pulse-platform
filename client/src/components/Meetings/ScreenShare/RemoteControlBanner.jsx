import { MousePointer, Pause, Play, XOctagon } from 'lucide-react';
import { useState } from 'react';

export default function RemoteControlBanner({
  controllerName = '',
  onRevoke,
  onPauseToggle,
}) {
  const [isPaused, setIsPaused] = useState(false);

  if (!controllerName) return null;

  const handlePause = () => {
    setIsPaused(!isPaused);
    if (onPauseToggle) onPauseToggle(!isPaused);
  };

  return (
    <div className="fixed top-16 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-orange-500/50 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-xl animate-fadeIn">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-orange-500/20 text-orange-400 border border-orange-500/40">
        <MousePointer className="h-4 w-4 animate-pulse" />
      </div>

      <div className="flex flex-col text-xs">
        <span className="font-semibold text-slate-100 flex items-center gap-1">
          {controllerName} <span className="text-orange-400 font-normal">is controlling your screen</span>
        </span>
        <span className="text-[10px] text-slate-400">Press Esc or click Revoke to regain control immediately</span>
      </div>

      <div className="flex items-center gap-2 ml-2">
        <button
          onClick={handlePause}
          className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 transition-colors"
        >
          {isPaused ? <Play className="h-3 w-3 text-emerald-400" /> : <Pause className="h-3 w-3 text-amber-400" />}
          {isPaused ? 'Resume' : 'Pause'}
        </button>

        <button
          onClick={onRevoke}
          className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-600 px-3 py-1 text-xs font-bold text-white hover:bg-rose-500 transition-colors shadow-lg shadow-rose-600/30"
        >
          <XOctagon className="h-3.5 w-3.5" />
          Revoke Access
        </button>
      </div>
    </div>
  );
}