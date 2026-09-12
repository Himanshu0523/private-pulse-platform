import { X } from 'lucide-react';

const quickReactions = ['👍', '❤️', '🔥', '😂', '👏', '🎉', '😮', '🚀', '💯'];

export default function ReactionsPanel({ isOpen, onSelect, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 p-2 rounded-full border border-slate-700/80 bg-slate-900/95 backdrop-blur-xl shadow-2xl animate-fadeIn">
      {quickReactions.map((emoji) => (
        <button
          key={emoji}
          onClick={() => {
            onSelect(emoji);
            onClose();
          }}
          className="text-xl sm:text-2xl p-1.5 rounded-full hover:scale-125 transition-transform duration-150 hover:bg-slate-800"
        >
          {emoji}
        </button>
      ))}
      <div className="w-px h-6 bg-slate-800 mx-1" />
      <button
        onClick={onClose}
        className="p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        title="Close"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}