// import { useState } from 'react';
// import { PaperAirplaneIcon, FaceSmileIcon, PaperClipIcon } from '@heroicons/react/24/outline';
// import useMeetingChat from '@/hooks/useMeetingChat';
// import { useAuth } from '@/hooks/useAuth';

// export default function ChatDrawer({ roomCode, isOpen, onClose }) {
//   const { messages, sendMessage } = useMeetingChat(roomCode);
//   const { user } = useAuth();
//   const [text, setText] = useState('');

//   const handleSend = (e) => {
//     e.preventDefault();
//     if (!text.trim()) return;
//     sendMessage(text);
//     setText('');
//   };

//   if (!isOpen) return null;

//   return (
//     <div className="absolute right-0 top-0 h-full w-80 bg-white shadow-xl flex flex-col z-30">
//       <div className="flex items-center justify-between p-4 border-b">
//         <h3 className="font-semibold">Chat</h3>
//         <button onClick={onClose} className="text-gray-500 hover:text-gray-800">
//           ✕
//         </button>
//       </div>
//       <div className="flex-1 overflow-y-auto p-4 space-y-3">
//         {messages.map((msg, i) => (
//           <div key={i} className={`flex flex-col ${msg.sender === user?.id ? 'items-end' : 'items-start'}`}>
//             <span className="text-xs text-gray-500">{msg.senderName || 'Unknown'}</span>
//             <div
//               className={`mt-1 px-3 py-2 rounded-lg text-sm max-w-[85%] ${
//                 msg.sender === user?.id ? 'bg-blue-500 text-white' : 'bg-gray-100 text-gray-800'
//               }`}
//             >
//               {msg.text}
//             </div>
//           </div>
//         ))}
//       </div>
//       <form onSubmit={handleSend} className="border-t p-3 flex gap-2">
//         <button type="button" className="p-1 text-gray-500 hover:text-gray-800">
//           <FaceSmileIcon className="h-5 w-5" />
//         </button>
//         <button type="button" className="p-1 text-gray-500 hover:text-gray-800">
//           <PaperClipIcon className="h-5 w-5" />
//         </button>
//         <input
//           type="text"
//           value={text}
//           onChange={(e) => setText(e.target.value)}
//           placeholder="Type a message..."
//           className="flex-1 text-sm border rounded-lg px-2 py-1 focus:outline-none"
//         />
//         <button type="submit" className="p-1 text-blue-600 hover:text-blue-800">
//           <PaperAirplaneIcon className="h-5 w-5" />
//         </button>
//       </form>
//     </div>
//   );
// }


import { X, MessageSquare } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import MessageBubble from './MessageBubble';
import ChatInput from './ChatInput';
import TypingIndicator from './TypingIndicator';

export default function ChatDrawer({ isOpen, onClose, messages, onSend, currentUserId }) {
  const [replyingTo, setReplyingTo] = useState(null);
  const messagesEndRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSend = (text) => {
    onSend(text, replyingTo);
    setReplyingTo(null); // Clear reply state after sending
  };

  // Slide-in animation classes
  const drawerClasses = isOpen ? "translate-x-0 shadow-2xl" : "translate-x-full";

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-sm transition-opacity md:hidden"
          onClick={onClose}
        />
      )}

      {/* Chat Sidebar */}
      <div className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-border bg-surface transition-all duration-300 sm:w-80 md:w-96 ${drawerClasses}`}>
        
        {/* Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
          <div className="flex items-center gap-2 text-text">
            <MessageSquare className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-text">Meeting Chat</h3>
          </div>
          <button 
            onClick={onClose}
            className="rounded-lg p-2 text-muted transition-colors hover:bg-surface2 hover:text-text"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Messages Area */}
        <div className="flex flex-1 flex-col overflow-y-auto bg-background p-4 space-y-4">
          {messages?.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <MessageSquare className="mb-3 h-12 w-12 text-muted opacity-50" />
              <p className="text-sm font-medium text-text">No messages yet</p>
              <p className="text-xs text-muted">Start the conversation!</p>
            </div>
          ) : (
            messages.map((msg, idx) => (
              <MessageBubble 
                key={msg.id || idx}
                message={msg}
                isMe={msg.senderId === currentUserId}
                onReply={(message) => setReplyingTo(message)}
              />
            ))
          )}
          
          {/* Dummy Typing Indicator for Phase 3 UI testing */}
          <TypingIndicator usersTyping={['Ava']} />
          
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <ChatInput 
          onSend={handleSend}
          replyingTo={replyingTo}
          cancelReply={() => setReplyingTo(null)}
        />
        
      </div>
    </>
  );
}