import { useState, useEffect } from 'react';
import { Shield, Clock } from 'lucide-react';
import RecordingIndicator from '../Recording/RecordingIndicator';

export default function TopBar({ roomCode, meetingTitle, isRecording, recordingDuration }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatElapsed = (totalSeconds) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex h-16 w-full items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 shadow-sm backdrop-blur-md sm:px-6 z-30 text-white">
      {/* Left: Meeting Info */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
          <Shield className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <h2 className="text-sm font-semibold text-slate-100 sm:text-base">
            {meetingTitle || 'Pulse Meeting'}
          </h2>
          <span className="text-xs font-mono font-medium text-slate-400">
            Room: {roomCode}
          </span>
        </div>
      </div>

      {/* Right: Status Indicators */}
      <div className="flex items-center gap-3">
        {/* Recording pill */}
        <RecordingIndicator
          isRecording={isRecording}
          duration={recordingDuration}
        />

        {/* Live Elapsed Meeting Timer */}
        <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-800/80 px-3 py-1.5 text-xs font-mono font-medium text-slate-300 shadow-inner">
          <Clock className="h-3.5 w-3.5 text-indigo-400" />
          <span>{formatElapsed(elapsed)}</span>
        </div>
      </div>
    </div>
  );
}