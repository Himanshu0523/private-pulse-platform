import { useState, useEffect } from 'react';
import { ClockIcon, SignalIcon } from '@heroicons/react/24/outline';

export default function TopBar({ roomCode, isRecording, meetingTitle }) {
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((prev) => prev + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h ? h + ':' : ''}${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div className="flex items-center justify-between bg-gray-900 text-white px-4 py-2">
      <div className="flex items-center gap-3">
        <span className="text-sm font-medium">{meetingTitle || roomCode}</span>
      </div>
      <div className="flex items-center gap-4">
        {isRecording && (
          <div className="flex items-center gap-1 text-red-400">
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            <span className="text-xs">REC</span>
          </div>
        )}
        <div className="flex items-center gap-1 text-gray-300">
          <ClockIcon className="h-4 w-4" />
          <span className="text-sm">{formatTime(elapsed)}</span>
        </div>
        <SignalIcon className="h-4 w-4 text-green-400" />
      </div>
    </div>
  );
}