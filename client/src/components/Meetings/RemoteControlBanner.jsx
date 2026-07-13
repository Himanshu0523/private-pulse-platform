import { XMarkIcon } from '@heroicons/react/24/outline';

export default function RemoteControlBanner({ controllerName, onRevoke }) {
  return (
    <div className="absolute top-16 left-1/2 transform -translate-x-1/2 bg-orange-500 text-white px-4 py-2 rounded-full flex items-center gap-2 shadow-lg z-50">
      <span className="text-sm">{controllerName} is controlling your screen</span>
      <button onClick={onRevoke} className="text-white hover:text-gray-200"><XMarkIcon className="h-4 w-4" /></button>
    </div>
  );
}