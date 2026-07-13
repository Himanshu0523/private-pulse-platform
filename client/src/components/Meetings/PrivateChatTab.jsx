import { useState } from 'react';
import { PaperAirplaneIcon } from '@heroicons/react/24/outline';
import useMeetingChat from '@/hooks/useMeetingChat'; // you'll need to extend this hook for private messages

export default function PrivateChatTab({ participantId, participantName, onClose }) {
  const { messages, sendPrivateMessage } = useMeetingChat(null, participantId); // custom hook
  const [text, setText] = useState('');

  const handleSend = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    sendPrivateMessage(text);
    setText('');
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between p-2 border-b">
        <span className="font-semibold text-sm">{participantName}</span>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-800">✕</button>
      </div>
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {messages.map((msg, i) => (
          <div key={i} className={`flex ${msg.sender === 'me' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] px-3 py-2 rounded-lg text-sm ${msg.sender === 'me' ? 'bg-blue-500 text-white' : 'bg-gray-100'}`}>
              {msg.text}
            </div>
          </div>
        ))}
      </div>
      <form onSubmit={handleSend} className="border-t p-2 flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Private message..." className="flex-1 text-sm border rounded px-2 py-1" />
        <button type="submit" className="text-blue-600"><PaperAirplaneIcon className="h-5 w-5" /></button>
      </form>
    </div>
  );
}