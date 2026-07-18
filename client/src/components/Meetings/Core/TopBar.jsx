// import { useState, useEffect } from 'react';
// import { ClockIcon, SignalIcon } from '@heroicons/react/24/outline';

// export default function TopBar({ roomCode, isRecording, meetingTitle }) {
//   const [elapsed, setElapsed] = useState(0);

//   useEffect(() => {
//     const timer = setInterval(() => setElapsed((prev) => prev + 1), 1000);
//     return () => clearInterval(timer);
//   }, []);

//   const formatTime = (seconds) => {
//     const h = Math.floor(seconds / 3600);
//     const m = Math.floor((seconds % 3600) / 60);
//     const s = seconds % 60;
//     return `${h ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
//   };

//   return (
//     <div className="flex items-center justify-between bg-gray-900 text-white px-4 py-2">
//       <div className="flex items-center gap-3">
//         <span className="text-sm font-medium">{meetingTitle || roomCode}</span>
//       </div>
//       <div className="flex items-center gap-4">
//         {isRecording && (
//           <div className="flex items-center gap-1 text-red-400">
//             <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
//             <span className="text-xs">REC</span>
//           </div>
//         )}
//         <div className="flex items-center gap-1 text-gray-300">
//           <ClockIcon className="h-4 w-4" />
//           <span className="text-sm">{formatTime(elapsed)}</span>
//         </div>
//         <SignalIcon className="h-4 w-4 text-green-400" />
//       </div>
//     </div>
//   );
// }


import { Shield, Clock } from 'lucide-react';
import RecordingIndicator from '../Recording/RecordingIndicator'; // Import the new component

export default function TopBar({ roomCode, meetingTitle, isRecording, recordingDuration }) {
  return (
    <div className="flex h-16 w-full items-center justify-between border-b border-border bg-surface px-4 shadow-sm sm:px-6">
      
      {/* Left: Meeting Info */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Shield className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <h2 className="text-sm font-semibold text-text sm:text-base">{meetingTitle}</h2>
          <span className="text-xs font-medium text-muted">Room: {roomCode}</span>
        </div>
      </div>

      {/* Right: Status Indicators */}
      <div className="flex items-center gap-3">
        
        {/* INJECTED: The new recording pill will naturally appear here when active */}
        <RecordingIndicator 
          isRecording={isRecording} 
          duration={recordingDuration} 
        />

        <div className="flex items-center gap-2 rounded-lg bg-surface2 px-3 py-1.5 text-sm font-medium text-text">
          <Clock className="h-4 w-4 text-muted" />
          <span>00:00</span>
        </div>
      </div>

    </div>
  );
}