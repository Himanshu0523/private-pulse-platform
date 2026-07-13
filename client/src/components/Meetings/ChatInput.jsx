import { useState, useRef } from 'react';
import { PaperAirplaneIcon, FaceSmileIcon, PaperClipIcon, MicrophoneIcon } from '@heroicons/react/24/outline';

import FilePreview from './FilePreview';

export default function ChatInput({ onSend, onAttach, onVoiceRecord }) {
  const [text, setText] = useState('');
  const [showEmoji, setShowEmoji] = useState(false);
  const fileInputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (text.trim()) {
      onSend(text);
      setText('');
    }
  };

  return (
    <div className="flex items-end gap-2 p-2 border-t">
      <button onClick={() => setShowEmoji(!showEmoji)} className="text-gray-500 hover:text-gray-700"><FaceSmileIcon className="h-5 w-5" /></button>
      <button onClick={() => fileInputRef.current?.click()} className="text-gray-500 hover:text-gray-700"><PaperClipIcon className="h-5 w-5" /></button>
      <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => onAttach(e.target.files[0])} />
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type a message..."
        rows={1}
        className="flex-1 resize-none border rounded-lg px-3 py-2 text-sm focus:outline-none"
        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } }}
      />
      {text.trim() ? (
        <button onClick={handleSubmit} className="text-blue-600"><PaperAirplaneIcon className="h-5 w-5" /></button>
      ) : (
        <button onMouseDown={onVoiceRecord} className="text-gray-500 hover:text-gray-700"><MicrophoneIcon className="h-5 w-5" /></button>
      )}
      {showEmoji && <EmojiPicker onSelect={(emoji) => setText(t => t + emoji)} onClose={() => setShowEmoji(false)} />}
    </div>
  );
}