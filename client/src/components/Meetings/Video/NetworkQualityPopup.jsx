import { SignalIcon } from '@heroicons/react/24/outline';

export default function NetworkQualityPopup({ quality, onClose }) {
  const levels = { poor: 'text-red-500', fair: 'text-yellow-500', good: 'text-green-500' };
  return (
    <div className="absolute top-12 right-4 bg-white rounded-lg shadow-xl p-4 w-48 z-50">
      <div className="flex items-center gap-2">
        <SignalIcon className={`h-5 w-5 ${levels[quality]}`} />
        <span className="text-sm font-medium capitalize">{quality} connection</span>
      </div>
      <button onClick={onClose} className="mt-2 text-xs text-blue-600 hover:underline">Close</button>
    </div>
  );
}