import { Reply, Edit3, Trash2, Pin, Copy, Bookmark } from 'lucide-react';

const ACTIONS = [
  { id: 'reply', label: 'Reply', icon: Reply },
  { id: 'pin', label: 'Pin Message', icon: Pin },
  { id: 'bookmark', label: 'Save Bookmark', icon: Bookmark },
  { id: 'copy', label: 'Copy Text', icon: Copy },
  { id: 'edit', label: 'Edit Message', icon: Edit3, isOwnerOnly: true },
  { id: 'delete', label: 'Delete Message', icon: Trash2, danger: true },
];

export default function MessageContextMenu({
  x = 0,
  y = 0,
  isOwner = false,
  onAction,
  onClose,
}) {
  return (
    <div
      className="fixed z-50 flex w-48 flex-col rounded-2xl border border-slate-700/80 bg-slate-900/95 py-1.5 text-xs text-slate-200 shadow-2xl backdrop-blur-2xl animate-fadeIn"
      style={{ left: Math.min(x, window.innerWidth - 200), top: Math.min(y, window.innerHeight - 250) }}
    >
      {ACTIONS.map((action) => {
        if (action.isOwnerOnly && !isOwner) return null;
        const Icon = action.icon;
        return (
          <button
            key={action.id}
            onClick={() => {
              if (onAction) onAction(action.id);
              if (onClose) onClose();
            }}
            className={`flex items-center gap-2.5 px-3.5 py-2 text-left font-medium transition-colors ${
              action.danger
                ? 'text-rose-400 hover:bg-rose-500/20 hover:text-rose-300'
                : 'hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{action.label}</span>
          </button>
        );
      })}
    </div>
  );
}