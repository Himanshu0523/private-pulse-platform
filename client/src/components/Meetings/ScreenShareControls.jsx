import { StopIcon, PencilSquareIcon, CursorArrowRippleIcon } from '@heroicons/react/24/outline';

export default function ScreenShareControls({ onStopSharing, isHost, onToggleAnnotation, annotationActive, onRequestRemoteControl, remoteControlActive }) {
  return (
    <div className="absolute top-16 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white rounded-full px-4 py-2 flex items-center gap-4 shadow-xl z-50">
      <span className="text-sm">You're sharing your screen</span>
      <button onClick={onToggleAnnotation} className={`p-2 rounded-full ${annotationActive ? 'bg-blue-500' : 'hover:bg-gray-700'}`} title="Annotation">
        <PencilSquareIcon className="h-5 w-5" />
      </button>
      {isHost && (
        <button onClick={onRequestRemoteControl} className="p-2 rounded-full hover:bg-gray-700" title="Request remote control">
          <CursorArrowRippleIcon className="h-5 w-5" />
        </button>
      )}
      <button onClick={onStopSharing} className="bg-red-600 p-2 rounded-full hover:bg-red-700" title="Stop sharing">
        <StopIcon className="h-5 w-5" />
      </button>
    </div>
  );
}