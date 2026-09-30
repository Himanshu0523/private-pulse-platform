import { Shield, User } from 'lucide-react';

export default function MentionAutocomplete({
  participants = [],
  onSelect,
  position = 'bottom-16',
}) {
  if (!participants || participants.length === 0) return null;

  return (
    <div
      className={`absolute left-0 z-50 flex w-64 flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/95 shadow-2xl backdrop-blur-2xl animate-scaleUp ${position}`}
    >
      <div className="border-b border-slate-800 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        Mention Participant
      </div>
      <div className="max-h-48 overflow-y-auto p-1">
        {participants.map((p) => {
          const user = p.user || p;
          const name = user.displayName || user.name || 'User';
          const isHost = p.role === 'host' || p.isHost;

          return (
            <button
              key={user._id || user.id || name}
              onClick={() => onSelect(user)}
              className="flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-slate-200 transition-colors hover:bg-indigo-600/20 hover:text-white"
            >
              <div className="flex items-center gap-2 truncate">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 text-[10px] font-bold text-white">
                  {name.charAt(0).toUpperCase()}
                </div>
                <span className="truncate font-semibold">{name}</span>
              </div>

              {isHost ? (
                <span className="flex items-center gap-1 rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-400 border border-indigo-500/30">
                  <Shield className="h-3 w-3" /> Host
                </span>
              ) : (
                <span className="text-[10px] text-slate-500 flex items-center gap-1">
                  <User className="h-3 w-3" /> Member
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}