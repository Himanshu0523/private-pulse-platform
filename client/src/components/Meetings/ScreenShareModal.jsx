import { useState } from 'react';

export default function ScreenShareModal({ onShare, onClose }) {
  const [audio, setAudio] = useState(false);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-96">
        <h2 className="text-lg font-semibold mb-4">Share your screen</h2>
        <p className="text-sm text-gray-500 mb-3">Choose what to share:</p>
        <div className="space-y-2">
          <button
            onClick={() => onShare('screen', audio)}
            className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
          >
            Entire Screen
          </button>
          <button
            onClick={() => onShare('window', audio)}
            className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
          >
            Application Window
          </button>
          <button
            onClick={() => onShare('tab', audio)}
            className="w-full text-left p-3 border rounded-lg hover:bg-gray-50"
          >
            Browser Tab
          </button>
        </div>
        <label className="flex items-center gap-2 mt-3 text-sm">
          <input type="checkbox" checked={audio} onChange={() => setAudio(!audio)} />
          Share system audio
        </label>
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}