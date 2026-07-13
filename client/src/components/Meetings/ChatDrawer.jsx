import { useState } from 'react';
import { PaperAirplaneIcon, FaceSmileIcon, PaperClipIcon } from '@heroicons/react/24/outline';
import useMeetingChat from '@/hooks/useMeetingChat';
import { useAuth } from '@/hooks/useAuth';

export default function ChatDrawer({ roomCode, isOpen, onClose }) {
  const { messages, sendMessage } = useMeetingChat(roomCode);
  const { user } = useAuth();
  const [text, setText] = useState('');

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendMessage(text);
    setText('');
  };

  if (!isOpen) return null;

  return (
    <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl flex flex-col z-30">
      <div className="flex items-center justify-between p-4 border-b">
        <h3 className="font-semibold">Chat</h3>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
          ✕
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, i) => (
          <div key={i} className={`flex flex-col ${msg.sender === user?.id ? 'items-end' : 'items-start'}`}>
            <span className="text-xs text-gray-500">{msg.senderName || 'Unknown'}</span>
            <div
              className={`mt-1 px-3 py-2 rounded-lg text-sm max-w-[85%] ${
                msg.sender === user?.id ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-800'
              }`}
            >
              {msg.text}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="border-t p-3 flex gap-2">
        <button type="button" className="p-1 text-gray-500 hover:text-gray-800">
          <FaceSmileIcon className="h-5 w-5" />
        </button>
        <button type="button" className="p-1 text-gray-500 hover:text-gray-800">
          <PaperClipIcon className="h-5 w-5" />
        </button>
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="flex-1 text-sm border rounded-lg px-2 py-1 focus:outline-none"
        />
        <button type="submit" className="p-1 text-blue-600 hover:text-blue-800">
          <PaperAirplaneIcon className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}