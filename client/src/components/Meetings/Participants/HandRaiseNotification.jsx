import { Hand, Mic, X } from 'lucide-react';

export default function HandRaiseNotification({
  userName = '',
  handCount = 1,
  onLowerHand,
  onSpotlight,
  isHost = true,
  onDismiss,
}) {
  if (!userName) return null;

  return (
    <div className="fixed top-16 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full border border-amber-500/40 bg-slate-900/95 px-4 py-2.5 shadow-2xl backdrop-blur-xl animate-bounce-short">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
        <Hand className="h-4 w-4 animate-pulse" />
      </div>

      <div className="flex flex-col text-xs">
        <span className="font-semibold text-slate-100 flex items-center gap-1.5">
          {userName} <span className="text-amber-400 font-normal">raised a hand</span>
        </span>
        {handCount > 1 && (
          <span className="text-[10px] text-slate-400">+{handCount - 1} other participant waiting</span>
        )}
      </div>

      <div className="flex items-center gap-2 ml-2">
        {isHost ? (
          <>
            {onSpotlight && (
              <button
                onClick={onSpotlight}
                className="flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-500 transition-colors shadow"
              >
                <Mic className="h-3 w-3" /> Grant Speaker
              </button>
            )}
            <button
              onClick={onLowerHand}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition-colors"
            >
              Lower Hand
            </button>
          </>
        ) : (
          <span className="text-[10px] font-medium text-slate-400">Waiting for host</span>
        )}

        {onDismiss && (
          <button
            onClick={onDismiss}
            className="p-1 text-slate-500 hover:text-slate-300 transition-colors"
            title="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}