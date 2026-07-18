import { useState } from 'react';
import { DocumentTextIcon } from '@heroicons/react/24/outline';

export default function NotesDrawer({ isOpen, onClose }) {
  const [notes, setNotes] = useState('');
  const [isShared, setIsShared] = useState(true);

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl flex flex-col z-30">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold">Notes</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">✕</button>
      </div>
      <div className="flex items-center gap-2 px-4 pt-3">
        <button
          onClick={() => setIsShared(true)}
          className={`text-sm px-3 py-1 rounded-full ${isShared ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}
        >
          Shared
        </button>
        <button
          onClick={() => setIsShared(false)}
          className={`text-sm px-3 py-1 rounded-full ${!isShared ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'}`}
        >
          Personal
        </button>
      </div>
      <textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className="flex-1 m-3 p-3 border rounded-lg resize-none text-sm focus:outline-none"
        placeholder={isShared ? 'Collaborate with others...' : 'Private notes...'}
      />
      <div className="p-3 border-t flex justify-between items-center">
        <span className="text-xs text-gray-400">Auto‑saved</span>
        <button className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800">
          <DocumentTextIcon className="h-4 w-4" />
          Export
        </button>
      </div>
    </div>
  );
}