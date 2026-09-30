import { Lock, Unlock, ShieldAlert } from 'lucide-react';
import { useState } from 'react';

export default function LockMeetingToggle({
  isLocked = false,
  onToggle,
  isHost = true,
}) {
  const [showConfirm, setShowConfirm] = useState(false);

  if (!isHost) return null;

  const handleAction = () => {
    if (!isLocked) {
      // Prompt confirmation when locking meeting
      setShowConfirm(true);
    } else {
      if (onToggle) onToggle(false);
    }
  };

  const confirmLock = () => {
    setShowConfirm(false);
    if (onToggle) onToggle(true);
  };

  return (
    <div className="relative inline-block">
      <button
        onClick={handleAction}
        className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all border shadow-md ${
          isLocked
            ? 'border-rose-500/40 bg-rose-500/20 text-rose-400 hover:bg-rose-500/30'
            : 'border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700 hover:text-white'
        }`}
        title={isLocked ? 'Meeting is locked. Click to unlock.' : 'Lock meeting to prevent new participants from joining.'}
      >
        {isLocked ? (
          <Lock className="h-4 w-4 text-rose-400 animate-pulse" />
        ) : (
          <Unlock className="h-4 w-4 text-slate-400" />
        )}
        <span>{isLocked ? 'Locked' : 'Lock Meeting'}</span>
      </button>

      {/* Lock Confirmation Modal */}
      {showConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-md">
          <div className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl animate-scaleUp">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-500/20 border border-rose-500/30">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">Lock Meeting?</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              When a meeting is locked, no additional participants or guests can join, even if they have the link or passcode.
            </p>
            <div className="flex justify-end gap-2 mt-2">
              <button
                onClick={() => setShowConfirm(false)}
                className="rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                Cancel
              </button>
              <button
                onClick={confirmLock}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-500 shadow-lg shadow-rose-600/30"
              >
                Lock Immediately
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}