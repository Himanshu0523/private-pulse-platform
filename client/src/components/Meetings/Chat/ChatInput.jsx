// import { useState, useRef } from 'react';
// import { PaperAirplaneIcon, FaceSmileIcon, PaperClipIcon, MicrophoneIcon } from '@heroicons/react/24/outline';

// import FilePreview from './FilePreview';

// export default function ChatInput({ onSend, onAttach, onVoiceRecord }) {
//   const [text, setText] = useState('');
//   const [showEmoji, setShowEmoji] = useState(false);
//   const fileInputRef = useRef(null);

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     if (text.trim()) {
//       onSend(text);
//       setText('');
//     }
//   };

//   return (
//     <div className="flex items-end gap-2 p-2 border-t">
//       <button onClick={() => setShowEmoji(!showEmoji)} className="text-gray-500 hover:text-gray-700"><FaceSmileIcon className="h-5 w-5" /></button>
//       <button onClick={() => fileInputRef.current?.click()} className="text-gray-500 hover:text-gray-700"><PaperClipIcon className="h-5 w-5" /></button>
//       <input type="file" ref={fileInputRef} className="hidden" onChange={(e) => onAttach(e.target.files[0])} />
//       <textarea
//         value={text}
//         onChange={(e) => setText(e.target.value)}
//         placeholder="Type a message..."
//         rows={1}
//         className="flex-1 resize-none border rounded-lg px-3 py-2 text-sm focus:outline-none"
//         onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } }}
//       />
//       {text.trim() ? (
//         <button onClick={handleSubmit} className="text-blue-600"><PaperAirplaneIcon className="h-5 w-5" /></button>
//       ) : (
//         <button onMouseDown={onVoiceRecord} className="text-gray-500 hover:text-gray-700"><MicrophoneIcon className="h-5 w-5" /></button>
//       )}
//       {showEmoji && <EmojiPicker onSelect={(emoji) => setText(t => t + emoji)} onClose={() => setShowEmoji(false)} />}
//     </div>
//   );
// }


import { Smile, Send, X, Paperclip } from 'lucide-react';
import { useState } from 'react';

export default function ChatInput({ onSend, replyingTo, cancelReply }) {
  const [text, setText] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text, replyingTo);
    setText('');
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col border-t border-border bg-surface p-3 sm:p-4">
      
      {/* Replying To Banner */}
      {replyingTo && (
        <div className="mb-3 flex items-center justify-between rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs">
          <div className="flex flex-col truncate">
            <span className="font-semibold text-primary">Replying to {replyingTo.senderName}</span>
            <span className="truncate text-muted">{replyingTo.text}</span>
          </div>
          <button type="button" onClick={cancelReply} className="rounded-full p-1 text-muted hover:bg-surface2 hover:text-text">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Input Field */}
      <div className="flex items-end gap-2 rounded-xl border border-border bg-surface2 p-1.5 transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
        <button type="button" className="p-2 text-muted transition-colors hover:text-text">
          <Paperclip className="h-5 w-5" />
        </button>
        
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message..."
          className="max-h-32 min-h-[40px] w-full bg-transparent px-2 py-2.5 text-sm text-text outline-none placeholder:text-muted"
        />

        <button type="button" className="p-2 text-muted transition-colors hover:text-text">
          <Smile className="h-5 w-5" />
        </button>

        <button 
          type="submit" 
          disabled={!text.trim()}
          className="m-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-white shadow-md transition-all hover:bg-primaryHover disabled:opacity-50 disabled:hover:bg-primary"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}