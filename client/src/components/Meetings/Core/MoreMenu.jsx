import { useState } from 'react';
import {
  Cog6ToothIcon,
  VideoCameraIcon,
  DocumentTextIcon,
  Bars3Icon,
  StopIcon,
} from '@heroicons/react/24/outline';

export default function MoreMenu({ onSettings, onNotes, onPolls, onRecord, onEndMeeting }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="bg-gray-700 text-white p-3 rounded-full hover:bg-gray-600"
      >
        <Cog6ToothIcon className="h-6 w-6" />
      </button>
      {open && (
        <div className="absolute bottom-14 right-0 bg-white rounded-lg shadow-xl py-2 w-48 z-50">
          <button
            onClick={() => { setOpen(false); onSettings(); }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2"
          >
            <Cog6ToothIcon className="h-4 w-4" /> Settings
          </button>
          <button
            onClick={() => { setOpen(false); onNotes(); }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2"
          >
            <DocumentTextIcon className="h-4 w-4" /> Notes
          </button>
          <button
            onClick={() => { setOpen(false); onPolls(); }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2"
          >
            <Bars3Icon className="h-4 w-4" /> Polls
          </button>
          <button
            onClick={() => { setOpen(false); onRecord(); }}
            className="w-full text-left px-4 py-2 text-sm hover:bg-gray-100 flex items-center gap-2"
          >
            <VideoCameraIcon className="h-4 w-4" /> Record
          </button>
          <hr className="my-1" />
          <button
            onClick={() => { setOpen(false); onEndMeeting(); }}
            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
          >
            <StopIcon className="h-4 w-4" /> End Meeting
          </button>
        </div>
      )}
    </div>
  );
}