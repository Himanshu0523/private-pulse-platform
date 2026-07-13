import { FaceSmileIcon } from '@heroicons/react/24/outline';

const quickReactions = ['👍', '❤️', '😂', '👏', '🎉', '😮'];

export default function ReactionsPanel({ isOpen, onSelect, onClose }) {
  if (!isOpen) return null;

  return (
    <div className="absolute bottom-20 left-1/2 transform -translate-x-1/2 bg-white rounded-full shadow-xl p-2 flex gap-2 z-40">
      {quickReactions.map((emoji) => (
        <button key={emoji} onClick={() => onSelect(emoji)} className="text-2xl hover:scale-125 transition-transform">
          {emoji}
        </button>
      ))}
      <button onClick={onClose} className="text-gray-400 hover:text-gray-600 p-1">
        <FaceSmileIcon className="h-5 w-5" />
      </button>
    </div>
  );
}