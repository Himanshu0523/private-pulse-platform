// import { useState, useRef, useEffect, memo } from 'react';
// import { useParams, useNavigate, Link } from 'react-router-dom';
// import { useMessages } from '@/features/chat/hooks/useMessages';
// import { useTyping } from '@/features/chat/hooks/useTyping';
// import { useAuth } from '@/hooks/useAuth';
// import { PaperAirplaneIcon, PaperClipIcon, ArrowLeftIcon, UserGroupIcon } from '@heroicons/react/24/outline';
// import Spinner from '@/components/ui/Spinner';
// import { getConversationById } from '@/features/chat/api/conversations';
// import { useDecryptedMessage } from '@/features/chat/hooks/useDecryptedMessage';

// // Safe memoized component to execute hook logic for message decryption
// const DecryptedText = memo(({ msg }) => {
//   const decrypted = useDecryptedMessage(msg);
//   return <p className="break-words">{decrypted || (msg.isEncrypted ? "🔒 Decrypting..." : msg.text)}</p>;
// });
// DecryptedText.displayName = "DecryptedText";

// export default function GroupChatPage() {
//   const { conversationId } = useParams();
//   const { messages, loading, send } = useMessages(conversationId);
//   const emitTyping = useTyping(conversationId);
//   const [text, setText] = useState('');
//   const [file, setFile] = useState(null);
//   const { user } = useAuth();
//   const currentUserId = user?.id || user?._id;
//   const messagesEndRef = useRef(null);
//   const navigate = useNavigate();
//   const [conversation, setConversation] = useState(null);

//   useEffect(() => {
//     if (conversationId) {
//       getConversationById(conversationId)
//         .then(setConversation)
//         .catch(err => console.error("Failed to fetch group conversation:", err));
//     }
//   }, [conversationId]);

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
//   }, [messages]);

//   const handleSubmit = (e) => {
//     e.preventDefault();
//     if (!text.trim() && !file) return;

//     if (file) {
//       const formData = new FormData();
//       formData.append('conversationId', conversationId);
//       formData.append('text', text);
//       formData.append('file', file);
//       formData.append('type', file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file');
//       send(formData);
//     } else {
//       send({ text: text.trim(), replyTo: null });
//     }

//     setText('');
//     setFile(null);
//   };

//   if (loading && messages.length === 0) return <Spinner />;

//   return (
//     <div className="flex flex-col h-full bg-gray-50 dark:bg-gray-900">
//       {/* Header */}
//       <div className="flex items-center gap-3 p-3 border-b bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
//         <button onClick={() => navigate('/chat')} className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-750">
//           <ArrowLeftIcon className="h-5 w-5 text-gray-500" />
//         </button>
//         <div className="flex-1">
//           <h2 className="font-semibold text-gray-950 dark:text-gray-50">{conversation?.groupName || "Group Chat"}</h2>
//           <p className="text-xs text-gray-500">{conversation?.participants?.length || 0} participants</p>
//         </div>
//         <Link to={`/chat/group/${conversationId}/info`} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-750">
//           <UserGroupIcon className="h-5 w-5 text-gray-500 hover:text-gray-700" />
//         </Link>
//       </div>

//       {/* Messages */}
//       <div className="flex-1 overflow-y-auto p-4 space-y-3">
//         {messages.length === 0 && !loading && (
//           <p className="text-center text-gray-400 mt-8">No messages yet. Start the conversation! 💬</p>
//         )}
//         {messages.map(msg => {
//           const senderId = String(msg.sender?._id || msg.sender);
//           const myId = String(currentUserId);
//           const isMine = senderId === myId;
//           return (
//             <div key={msg._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
//               <div className={`max-w-[75%] rounded-lg px-4 py-2 ${isMine ? 'bg-blue-600 text-white' : 'bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 border border-gray-100 dark:border-gray-700'}`}>
//                 {!isMine && (
//                   <p className="text-xs font-semibold mb-1 text-blue-500">{msg.sender?.displayName || 'Unknown'}</p>
//                 )}
//                 {msg.type === 'text' || !msg.type ? (
//                   <DecryptedText msg={msg} />
//                 ) : msg.type === 'image' ? (
//                   <img src={msg.fileUrl} alt="shared" className="max-w-full rounded shadow-sm" />
//                 ) : msg.type === 'video' ? (
//                   <video src={msg.fileUrl} controls className="max-w-full rounded shadow-sm" />
//                 ) : msg.type === 'file' ? (
//                   <a href={msg.fileUrl} download className="text-blue-500 hover:underline flex items-center gap-1">📂 {msg.fileMeta?.originalName || 'Download File'}</a>
//                 ) : (
//                   <DecryptedText msg={msg} />
//                 )}
//                 <div className="flex justify-end items-center gap-1 text-[10px] mt-1 opacity-70">
//                   <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
//                   {isMine && (
//                     <span>{msg.status === 'read' ? '✓✓' : msg.status === 'delivered' ? '✓✓' : msg.status === 'sending' ? '⏳' : '✓'}</span>
//                   )}
//                   {msg.editedAt && <span className="italic">edited</span>}
//                 </div>
//               </div>
//             </div>
//           );
//         })}
//         <div ref={messagesEndRef} />
//       </div>

//       {/* Input */}
//       <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 border-t bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
//         <label className="cursor-pointer p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-full">
//           <input type="file" className="hidden" onChange={e => setFile(e.target.files[0])} />
//           <PaperClipIcon className="h-5 w-5 text-gray-500" />
//         </label>
//         {file && (
//           <span className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300 px-2 py-1 rounded truncate max-w-[120px]">
//             📎 {file.name}
//           </span>
//         )}
//         <input
//           type="text"
//           placeholder="Type a message..."
//           value={text}
//           onChange={e => { setText(e.target.value); emitTyping(); }}
//           className="flex-1 border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:bg-gray-900 dark:border-gray-750 dark:text-white"
//         />
//         <button type="submit" disabled={!text.trim() && !file} className="text-blue-600 disabled:text-gray-400 p-2 hover:bg-blue-50 dark:hover:bg-gray-750 rounded-full">
//           <PaperAirplaneIcon className="h-5 w-5" />
//         </button>
//       </form>
//     </div>
//   );
// }


import { useState, useRef, useEffect, memo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useMessages } from '@/features/chat/hooks/useMessages';
import { useTyping } from '@/features/chat/hooks/useTyping';
import { useAuth } from '@/hooks/useAuth';
import {
  PaperAirplaneIcon,
  PaperClipIcon,
  FaceSmileIcon,
  UserGroupIcon,
  EllipsisHorizontalIcon,
  ArrowLeftIcon
} from '@heroicons/react/24/outline';
import Spinner from '@/components/ui/Spinner';
import { getConversationById } from '@/features/chat/api/conversations';
import { useDecryptedMessage } from '@/features/chat/hooks/useDecryptedMessage';
import { resolveFileUrl } from '@/utils/resolveFileUrl';

const DecryptedText = memo(({ msg }) => {
  const decrypted = useDecryptedMessage(msg);
  return <p className="break-words whitespace-pre-wrap">{decrypted || (msg.isEncrypted ? "🔒 Decrypting..." : msg.text)}</p>;
});
DecryptedText.displayName = "DecryptedText";

export default function GroupChatPage() {
  const { conversationId } = useParams();
  const { messages, loading, send } = useMessages(conversationId);
  const { isTyping, emitTyping } = useTyping(conversationId);
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const [conversation, setConversation] = useState(null);

  useEffect(() => {
    if (conversationId) {
      getConversationById(conversationId)
        .then(setConversation)
        .catch(err => console.error("Failed to fetch group conversation:", err));
    }
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    if (file) {
      const formData = new FormData();
      formData.append('conversationId', conversationId);
      formData.append('text', text);
      formData.append('file', file);
      formData.append('type', file.type.startsWith('image/') ? 'image' : file.type.startsWith('video/') ? 'video' : 'file');
      send(formData);
    } else {
      send({ text: text.trim(), replyTo: null });
    }
    setText('');
    setFile(null);
  };

  if (loading && messages.length === 0) return <Spinner />;

  return (
    <div className="flex flex-col h-full bg-background relative">
      
      {/* Header - Matches Image Layout */}
      <div className="px-4 md:px-6 py-4 border-b border-border flex items-center justify-between bg-surface shrink-0">
        <div className="flex items-center gap-3 md:gap-4">
          <button 
            onClick={() => navigate('/chat')} 
            className="md:hidden p-2 rounded-full hover:bg-surface2 text-muted transition-colors -ml-1"
            title="Back to Chats"
          >
            <ArrowLeftIcon className="h-5 w-5" />
          </button>
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white font-bold flex items-center justify-center shadow-sm">
              {conversation?.groupName ? conversation.groupName[0].toUpperCase() : 'G'}
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-surface"></span>
          </div>
          <div className="flex flex-col">
            <h2 className="font-semibold text-text text-sm leading-tight truncate max-w-[200px]">
              {conversation?.groupName || "Group Chat"}
            </h2>
            <p className="text-[11px] text-muted">
              {isTyping ? "Typing..." : `${conversation?.participants?.length || 0} members`}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Link to={`/chat/group/${conversationId}/info`} className="p-2 rounded-full hover:bg-surface2 text-muted hover:text-text transition-colors">
            <UserGroupIcon className="h-5 w-5" />
          </Link>
          <button className="p-2 rounded-full hover:bg-surface2 text-muted transition-colors">
            <EllipsisHorizontalIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 chat-bg">
        {messages.length === 0 && !loading && (
          <div className="text-center py-12">
            <p className="text-muted">No messages yet. Start the conversation! 💬</p>
          </div>
        )}
        {messages.map(msg => {
          const senderId = String(msg.sender?._id || msg.sender);
          const myId = String(currentUserId);
          const isMine = senderId === myId;

          return (
            <div key={msg._id} className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
              {!isMine && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mb-1 shadow-sm">
                  {msg.sender?.displayName ? msg.sender.displayName[0].toUpperCase() : 'U'}
                </div>
              )}

              <div className={`max-w-[75%] relative group transition-all duration-200
                ${isMine 
                  ? "bg-primary text-white rounded-2xl rounded-tr-xs px-4 py-2.5 shadow-sm"
                  : "bg-surface border border-border text-text rounded-2xl rounded-tl-xs px-4 py-2.5 shadow-sm"
                }`}
              >
                {!isMine && (
                  <p className="text-[10px] font-semibold mb-1 text-primary truncate max-w-[150px]">
                    {msg.sender?.displayName || 'Unknown'}
                  </p>
                )}
                
                {msg.isDeleted ? (
                  <p className="italic text-xs opacity-75 flex items-center gap-1.5 py-1">🚫 This message was deleted</p>
                ) : msg.type === 'text' || !msg.type ? (
                  <DecryptedText msg={msg} />
                ) : msg.type === 'image' ? (
                  <img src={resolveFileUrl(msg.fileUrl)} alt="shared" className="max-w-full rounded shadow-sm" />
                ) : msg.type === 'video' ? (
                  <video src={resolveFileUrl(msg.fileUrl)} controls className="max-w-full rounded shadow-sm" />
                ) : msg.type === 'file' ? (
                  <a href={resolveFileUrl(msg.fileUrl)} download className="text-primary hover:underline flex items-center gap-1">
                    📂 {msg.fileMeta?.originalName || 'Download File'}
                  </a>
                ) : (
                  <DecryptedText msg={msg} />
                )}

                <div className="flex justify-end items-center gap-1 text-[10px] mt-2 pt-1 border-t border-white/10 opacity-70">
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {isMine && (
                    <span>
                      {msg.status === 'read' ? '✓✓' : msg.status === 'delivered' ? '✓✓' : msg.status === 'sending' ? '⏳' : '✓'}
                    </span>
                  )}
                  {msg.editedAt && <span className="italic">edited</span>}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form - Matches Image Layout */}
      <form onSubmit={handleSubmit} className="px-6 py-4 border-t border-border bg-surface shrink-0">
        <div className="flex items-center gap-3 bg-background rounded-full px-4 py-2.5 border border-border">
          <label className="cursor-pointer text-muted hover:text-text transition-colors">
            <input type="file" className="hidden" onChange={(e) => setFile(e.target.files[0])} />
            <PaperClipIcon className="h-5 w-5" />
          </label>
          
          {file && (
            <span className="text-xs bg-primary/10 text-primary border border-primary/20 px-2.5 py-1 rounded-full font-medium truncate max-w-[120px]">
              📎 {file.name}
            </span>
          )}

          <input
            type="text"
            placeholder="Type a message..."
            value={text}
            onChange={(e) => { 
              setText(e.target.value); 
              emitTyping(); 
            }}
            className="flex-1 bg-transparent text-text placeholder-muted focus:outline-none text-sm py-1"
          />

          <div className="flex items-center gap-2 text-muted">
            <button type="button" className="hover:text-text transition-colors">
              <FaceSmileIcon className="h-5 w-5" />
            </button>
            <button type="button" className="hover:text-text transition-colors font-semibold text-xs">
              GIF
            </button>
            <button type="button" className="hover:text-text transition-colors">
              <FaceSmileIcon className="h-5 w-5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={(!text.trim() && !file)}
            className="w-9 h-9 flex items-center justify-center rounded-full bg-primary text-white shadow-sm hover:bg-primaryHover disabled:opacity-40 disabled:hover:bg-primary transition-all active:scale-95 ml-1"
          >
            <PaperAirplaneIcon className="h-4.5 w-4.5" />
          </button>
        </div>
      </form>
    </div>
  );
}