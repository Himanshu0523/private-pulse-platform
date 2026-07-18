import { useState } from 'react';
import { ClipboardIcon, EnvelopeIcon } from '@heroicons/react/24/outline';

export default function InviteModal({ roomCode, onClose }) {
  const link = `${window.location.origin}/room/${roomCode}`;
  const [email, setEmail] = useState('');

  const copyLink = () => navigator.clipboard.writeText(link);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-xl p-6 w-96">
        <h2 className="text-lg font-semibold mb-4">Invite participants</h2>
        <div className="flex items-center gap-2 mb-4">
          <input value={link} readOnly className="flex-1 border rounded px-2 py-1 text-sm" />
          <button onClick={copyLink} className="p-2 text-blue-600 hover:bg-blue-50 rounded">
            <ClipboardIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <EnvelopeIcon className="h-5 w-5 text-gray-400" />
          <input
            type="email"
            placeholder="Enter email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="flex-1 border rounded px-2 py-1 text-sm"
          />
          <button className="px-3 py-1 bg-blue-600 text-white rounded text-sm">Send</button>
        </div>
        <button onClick={onClose} className="mt-4 text-sm text-gray-500 hover:underline">
          Close
        </button>
      </div>
    </div>
  );
}