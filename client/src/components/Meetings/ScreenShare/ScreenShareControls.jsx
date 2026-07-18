// import { StopIcon, PencilSquareIcon, CursorArrowRippleIcon } from '@heroicons/react/24/outline';

// export default function ScreenShareControls({ onStopSharing, isHost, onToggleAnnotation, annotationActive, onRequestRemoteControl, remoteControlActive }) {
//   return (
//     <div className="absolute top-16 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white rounded-full px-4 py-2 flex items-center gap-4 shadow-xl z-50">
//       <span className="text-sm">You're sharing your screen</span>
//       <button onClick={onToggleAnnotation} className={`p-2 rounded-full ${annotationActive ? 'bg-blue-500' : 'hover:bg-gray-700'}`} title="Annotation">
//         <PencilSquareIcon className="h-5 w-5" />
//       </button>
//       {isHost && (
//         <button onClick={onRequestRemoteControl} className="p-2 rounded-full hover:bg-gray-700" title="Request remote control">
//           <CursorArrowRippleIcon className="h-5 w-5" />
//         </button>
//       )}
//       <button onClick={onStopSharing} className="bg-red-600 p-2 rounded-full hover:bg-red-700" title="Stop sharing">
//         <StopIcon className="h-5 w-5" />
//       </button>
//     </div>
//   );
// }


import { MonitorX, Edit3, MousePointer2 } from 'lucide-react';

export default function ScreenShareControls({ 
  onStopSharing, 
  onToggleAnnotation, 
  annotationActive 
}) {
  return (
    <div className="absolute left-1/2 top-6 z-40 -translate-x-1/2 animate-fadeInUp">
      <div className="flex items-center gap-4 rounded-full border border-border bg-surface/90 px-4 py-2 shadow-2xl backdrop-blur-xl">
        
        {/* Pulsing Indicator */}
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-green-500" />
          </span>
          <span className="text-sm font-semibold text-text">You are sharing your screen</span>
        </div>

        <div className="h-6 w-px bg-border" /> {/* Divider */}

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button 
            onClick={onToggleAnnotation}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              annotationActive 
                ? 'bg-primary text-white' 
                : 'bg-surface2 text-text hover:bg-border'
            }`}
          >
            <Edit3 className="h-4 w-4" />
            Annotate
          </button>

          <button 
            onClick={onStopSharing}
            className="flex items-center gap-1.5 rounded-lg bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-500 transition-colors hover:bg-red-500 hover:text-white"
          >
            <MonitorX className="h-4 w-4" />
            Stop Share
          </button>
        </div>

      </div>
    </div>
  );
}