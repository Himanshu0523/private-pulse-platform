// import { useState, useEffect, useRef, memo } from "react";
// import { useParams, useNavigate } from "react-router-dom";
// import { useMessages } from "@/features/chat/hooks/useMessages";
// import { useTyping } from "@/features/chat/hooks/useTyping";
// import { useAuth } from "@/hooks/useAuth";
// import {
//   PaperAirplaneIcon,
//   PaperClipIcon,
//   ArrowLeftIcon,
//   PhoneIcon,
//   VideoCameraIcon,
//   ChatBubbleLeftRightIcon,
//   TrashIcon,
//   ClockIcon,
// } from "@heroicons/react/24/outline";
// import { useCall } from "@/features/calls/hooks/useCall";
// import Spinner from "@/components/ui/Spinner";
// import { getConversationById, deleteConversation } from "@/features/chat/api/conversations";
// import { useEncryptionContext } from "@/context/EncryptionContext";
// import { useDecryptedMessage } from "@/features/chat/hooks/useDecryptedMessage";
// import { useChatStore } from "@/features/chat/store/chatStore";
// import ThreadPanel from "@/features/chat/components/ThreadPanel";
// import ReplyCounterBadge from "@/features/chat/components/ReplyCounterBadge";

// import ScheduleMessageModal from "@/features/chat/components/ScheduleMessageModal";
// import ScheduledMessagesDrawer from "@/features/chat/components/ScheduledMessagesDrawer";
// import ScheduledBadge from "@/features/chat/components/ScheduledBadge";
// import { useScheduledMessages } from "@/features/chat/hooks/useScheduledMessages";
// import PreviewCard from "@/features/chat/components/URLPreview/PreviewCard";
// import apiClient from "@/services/axios";

// const DecryptedText = memo(({ msg, otherParticipantId }) => {
//   const decrypted = useDecryptedMessage(msg, otherParticipantId);

//   // For non-encrypted messages, useDecryptedMessage returns msg.text directly
//   // Only show the "Decrypting..." spinner for encrypted messages that haven't resolved yet
//   const displayText = msg.isEncrypted
//     ? (decrypted ?? "🔒 Decrypting...")
//     : (decrypted ?? msg.text ?? "");

//   return (
//     <>
//       <p className="break-words whitespace-pre-wrap">{displayText}</p>
//       {msg.isEncrypted && decrypted && <PreviewCard message={msg} decryptedText={decrypted} />}
//     </>
//   );
// });
// DecryptedText.displayName = "DecryptedText";

// export default function DirectChatPage() {
//   const { conversationId } = useParams();
//   const { messages, loading, send, deleteMsg } = useMessages(conversationId);
//   const emitTyping = useTyping(conversationId);
//   const [text, setText] = useState("");
//   const [file, setFile] = useState(null);
//   const { startCall } = useCall();
//   const { user } = useAuth();
//   const currentUserId = user?.id || user?._id;
//   const messagesEndRef = useRef(null);
//   const navigate = useNavigate();
//   const [conversation, setConversation] = useState(null);
//   const { encryptFor, ready: encryptionReady } = useEncryptionContext();

//   // Thread state
//   const openThreadId = useChatStore((s) => s.openThreadId);
//   const setOpenThreadId = useChatStore((s) => s.setOpenThreadId);
//   const closeThread = useChatStore((s) => s.closeThread);

//   // Scheduled messages state
//   const [showScheduleModal, setShowScheduleModal] = useState(false);
//   const [showScheduledDrawer, setShowScheduledDrawer] = useState(false);
//   const [editingScheduledMessage, setEditingScheduledMessage] = useState(null);
//   const { pendingCount, refresh: refreshScheduled } = useScheduledMessages();
//   const [recipientKeyError, setRecipientKeyError] = useState(false);

//   const recipientUser = conversation?.participants?.find(
//     (p) => String(p.user?._id || p.user) !== String(currentUserId)
//   )?.user;
//   const recipientId = recipientUser?._id || recipientUser?.id;
//   const chatTitle = recipientUser?.displayName || "Direct Chat";

//   // Check if recipient has initialized E2EE keys
//   useEffect(() => {
//     let active = true;
//     if (conversation?.isEncrypted && recipientId) {
//       apiClient.get(`/keys/public/${recipientId}`)
//         .then(({ data }) => {
//           if (active) {
//             setRecipientKeyError(!data?.publicKey);
//           }
//         })
//         .catch((err) => {
//           if (active && err.response?.status === 404) {
//             setRecipientKeyError(true);
//           }
//         });
//     } else {
//       Promise.resolve().then(() => {
//         if (active) {
//           setRecipientKeyError(false);
//         }
//       });
//     }
//     return () => {
//       active = false;
//     };
//   }, [conversation?.isEncrypted, recipientId]);

//   // Fetch conversation
//   useEffect(() => {
//     if (conversationId) {
//       getConversationById(conversationId)
//         .then(setConversation)
//         .catch((err) => console.error("Failed to fetch conversation info:", err));
//       refreshScheduled();
//     }
//   }, [conversationId]);

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages]);

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (!text.trim() && !file) return;

//     if (file) {
//       const formData = new FormData();
//       formData.append("conversationId", conversationId);
//       formData.append("text", text);
//       formData.append("file", file);
//       formData.append(
//         "type",
//         file.type.startsWith("image/")
//           ? "image"
//           : file.type.startsWith("video/")
//             ? "video"
//             : "file"
//       );
//       send(formData);
//     } else {
//       if (conversation?.isEncrypted) {
//         if (!encryptionReady) return;
//         const recipient = conversation.participants?.find(
//           (p) => String(p.user?._id || p.user) !== String(currentUserId)
//         );
//         const recipientId = recipient?.user?._id || recipient?.user;
//         if (!recipientId) return;
//         try {
//           let sidecarPreview = null;
//           const urlMatch = text.trim().match(/(https?:\/\/[^\s]+)/i);
//           if (urlMatch) {
//             try {
//               const res = await apiClient.get(`/messages/fetch-preview?url=${encodeURIComponent(urlMatch[0])}`);
//               if (res.data?.preview) sidecarPreview = res.data.preview;
//             } catch (pErr) {
//               console.warn("Sidecar preview fetch failed:", pErr.message);
//             }
//           }

//           const encryptedPayload = await encryptFor(recipientId, text.trim());
//           send({
//             conversationId,
//             isEncrypted: true,
//             text: text.trim(),
//             preview: sidecarPreview,
//             ...encryptedPayload,
//             replyTo: null,
//           });
//         } catch (err) {
//           console.warn("Encryption failed:", err.message);
//           alert(err.message || "Failed to encrypt message. Recipient may not have initialized E2EE keys.");
//           return;
//         }
//       } else {
//         send({ text: text.trim(), replyTo: null });
//       }
//     }

//     setText("");
//     setFile(null);
//   };

//   const handleScheduleClose = (success) => {
//     setShowScheduleModal(false);
//     setEditingScheduledMessage(null);
//     if (success) {
//       setText("");
//       setFile(null);
//       refreshScheduled();
//     }
//   };

//   const openScheduleModal = () => {
//     if (!text.trim() && !file && !editingScheduledMessage) {
//       alert("Please type a message or attach a file first.");
//       return;
//     }
//     setShowScheduleModal(true);
//   };

//   if (loading && messages.length === 0) return <Spinner />;

//   const handleDeleteConversation = async () => {
//     if (window.confirm("Are you sure you want to delete this chat conversation? All messages will be permanently deleted.")) {
//       try {
//         await deleteConversation(conversationId);
//         navigate("/chat");
//       } catch (err) {
//         console.error("Failed to delete conversation:", err);
//         alert(err.response?.data?.message || "Failed to delete chat.");
//       }
//     }
//   };

//   return (
//     <div className="flex h-full relative">
//       {/* Main Chat Area */}
//       <div className={`flex flex-col flex-1 min-w-0 bg-gray-50 dark:bg-gray-900 ${openThreadId ? 'hidden lg:flex' : 'flex'}`}>
//         {/* Header */}
//         <div className="flex items-center gap-3 p-3.5 border-b bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border-gray-200/80 dark:border-gray-700/80 shadow-xs z-10">
//           <button
//             onClick={() => navigate("/chat")}
//             className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700/80 transition-colors"
//           >
//             <ArrowLeftIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
//           </button>

//           {/* Recipient Avatar & Title */}
//           <div className="flex items-center gap-2.5 flex-1 min-w-0">
//             <div className="relative">
//               <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
//                 {recipientUser?.avatar ? (
//                   <img src={recipientUser.avatar} alt="" className="w-full h-full rounded-full object-cover" />
//                 ) : (
//                   (chatTitle[0] || 'C').toUpperCase()
//                 )}
//               </div>
//               <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-gray-800"></span>
//             </div>
//             <div className="min-w-0 flex-1">
//               <h2 className="font-semibold text-sm text-gray-950 dark:text-gray-50 truncate flex items-center gap-2">
//                 <span>{chatTitle}</span>
//                 {conversation?.isEncrypted && (
//                   <span className="text-[10px] bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
//                     🔒 E2EE
//                   </span>
//                 )}
//               </h2>
//               <p className="text-[11px] text-gray-500 dark:text-gray-400 capitalize truncate">
//                 {recipientUser?.status || 'Active now'}
//               </p>
//             </div>
//           </div>

//           {/* Action Buttons */}
//           <div className="flex items-center gap-1.5">
//             <ScheduledBadge count={pendingCount} onClick={() => setShowScheduledDrawer(true)} />

//             <button
//               onClick={() => startCall({ conversationId, type: "audio" })}
//               className="p-2 rounded-full hover:bg-indigo-50 dark:hover:bg-gray-700/70 text-gray-600 dark:text-gray-300 transition-colors"
//               title="Start Audio Call"
//             >
//               <PhoneIcon className="h-4.5 w-4.5" />
//             </button>
//             <button
//               onClick={() => startCall({ conversationId, type: "video" })}
//               className="p-2 rounded-full hover:bg-indigo-50 dark:hover:bg-gray-700/70 text-gray-600 dark:text-gray-300 transition-colors"
//               title="Start Video Call"
//             >
//               <VideoCameraIcon className="h-4.5 w-4.5" />
//             </button>
//             <button
//               onClick={handleDeleteConversation}
//               className="p-2 rounded-full hover:bg-red-50 dark:hover:bg-red-950/60 text-red-500 transition-colors"
//               title="Delete Chat Conversation"
//             >
//               <TrashIcon className="h-4.5 w-4.5" />
//             </button>
//           </div>
//         </div>

//         {/* Messages */}
//         <div className="flex-1 overflow-y-auto p-4 space-y-3">
//           {messages.length === 0 && !loading && (
//             <div className="text-center py-8">
//               <p className="text-gray-400">No messages yet. Say hello! 👋</p>
//               {conversation?.isEncrypted && (
//                 <p className="text-xs text-gray-500 mt-2">🔒 Messages are end-to-end encrypted. No one outside of this chat can read them.</p>
//               )}
//             </div>
//           )}
//           {messages.map((msg) => {
//             const senderId = String(msg.sender?._id || msg.sender);
//             const myId = String(currentUserId);
//             const isMine = senderId === myId;
//             const isThreadReply = msg.isThreadReply;
//             const showThreadButton = !isThreadReply;
//             const isCurrentActiveThread = openThreadId === msg._id;

//             return (
//               <div
//                 key={msg._id}
//                 className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}
//               >
//                 {/* Recipient Avatar on Left Side */}
//                 {!isMine && (
//                   <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mb-1 shadow-xs">
//                     {recipientUser?.avatar ? (
//                       <img src={recipientUser.avatar} alt="" className="w-full h-full rounded-full object-cover" />
//                     ) : (
//                       (chatTitle[0] || 'C').toUpperCase()
//                     )}
//                   </div>
//                 )}

//                 <div
//                   className={`max-w-[75%] px-4 py-2.5 group relative transition-all duration-200 ${
//                     isCurrentActiveThread
//                       ? "ring-2 ring-indigo-500 ring-offset-2 dark:ring-offset-gray-900 shadow-lg shadow-indigo-500/20"
//                       : ""
//                   } ${
//                     isMine
//                       ? "bg-gradient-to-br from-blue-600 via-indigo-600 to-indigo-700 text-white rounded-2xl rounded-tr-xs shadow-sm"
//                       : "bg-white dark:bg-gray-800/90 text-gray-900 dark:text-gray-100 border border-gray-200/80 dark:border-gray-700/80 rounded-2xl rounded-tl-xs shadow-xs"
//                   }`}
//                 >
//                   {msg.isDeleted ? (
//                     <p className="italic text-xs opacity-75 flex items-center gap-1.5 py-1">
//                       <span>🚫</span>
//                       <span>This message was deleted</span>
//                     </p>
//                   ) : msg.type === "text" || !msg.type ? (
//                     <DecryptedText msg={msg} otherParticipantId={recipientId} />
//                   ) : msg.type === "image" ? (
//                     <img
//                       src={msg.fileUrl}
//                       alt="shared"
//                       className="max-w-full rounded shadow-sm"
//                     />
//                   ) : msg.type === "video" ? (
//                     <video
//                       src={msg.fileUrl}
//                       controls
//                       className="max-w-full rounded shadow-sm"
//                     />
//                   ) : msg.type === "file" ? (
//                     <a
//                       href={msg.fileUrl}
//                       download
//                       className="text-blue-500 hover:underline flex items-center gap-1"
//                     >
//                       📂 {msg.fileMeta?.originalName || "Download File"}
//                     </a>
//                   ) : (
//                     <DecryptedText msg={msg} otherParticipantId={recipientId} />
//                   )}

//                   {/* URL Link Preview Card for standard messages */}
//                   {!msg.isDeleted && !msg.isEncrypted && <PreviewCard message={msg} />}

//                   {/* Hover Actions: Thread Reply & Delete */}
//                   {!msg.isDeleted && (
//                     <div
//                       className={`absolute top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 flex items-center gap-1 z-10 ${
//                         isMine ? "-left-16" : "-right-16"
//                       }`}
//                     >
//                       {showThreadButton && (
//                         <button
//                           onClick={() => setOpenThreadId(msg._id)}
//                           className="p-1.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 shadow-md transform hover:scale-110"
//                           title="Reply in thread"
//                         >
//                           <ChatBubbleLeftRightIcon className="h-3.5 w-3.5 text-white" />
//                         </button>
//                       )}
//                       <button
//                         onClick={() => {
//                           if (window.confirm("Are you sure you want to delete this message?")) {
//                             deleteMsg(msg._id, isMine ? "everyone" : "me");
//                           }
//                         }}
//                         className="p-1.5 bg-red-600 text-white rounded-full hover:bg-red-700 shadow-md transform hover:scale-110"
//                         title={isMine ? "Delete for everyone" : "Delete for me"}
//                       >
//                         <TrashIcon className="h-3.5 w-3.5 text-white" />
//                       </button>
//                     </div>
//                   )}

//                   {/* Reply counter badge */}
//                   {!isThreadReply && msg.replyCount > 0 && (
//                     <ReplyCounterBadge
//                       replyCount={msg.replyCount}
//                       lastReplyAt={msg.lastReplyAt}
//                       onClick={() => setOpenThreadId(msg._id)}
//                     />
//                   )}

//                   <div className="flex justify-between items-center gap-3 text-[11px] mt-2 pt-1 border-t border-black/5 dark:border-white/10 opacity-90">
//                     {showThreadButton && (
//                       <button
//                         type="button"
//                         onClick={() => setOpenThreadId(msg._id)}
//                         className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold transition-colors ${
//                           isMine
//                             ? "bg-white/20 hover:bg-white/30 text-white"
//                             : "bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200/50 dark:border-indigo-800/50"
//                         }`}
//                       >
//                         <ChatBubbleLeftRightIcon className="h-3.5 w-3.5" />
//                         <span>{msg.replyCount > 0 ? `${msg.replyCount} ${msg.replyCount === 1 ? 'reply' : 'replies'}` : 'Start Thread'}</span>
//                       </button>
//                     )}

//                     <div className="flex items-center gap-1 ml-auto opacity-70">
//                       <span>
//                         {new Date(msg.createdAt).toLocaleTimeString([], {
//                           hour: "2-digit",
//                           minute: "2-digit",
//                         })}
//                       </span>
//                       {isMine && (
//                         <span className="inline-flex items-center">
//                           {msg.status === "read" ? (
//                             <span className="text-sky-300 font-bold tracking-tighter" title="Read">✓✓</span>
//                           ) : msg.status === "delivered" ? (
//                             <span className="text-white/80 font-bold tracking-tighter" title="Delivered">✓✓</span>
//                           ) : msg.status === "sending" ? (
//                             <span className="text-white/60 text-[10px]" title="Sending...">⏳</span>
//                           ) : (
//                             <span className="text-white/80 font-bold" title="Sent">✓</span>
//                           )}
//                         </span>
//                       )}
//                       {msg.editedAt && <span className="italic">edited</span>}
//                     </div>
//                   </div>
//                 </div>
//               </div>
//             );
//           })}
//           <div ref={messagesEndRef} />
//         </div>

//         {recipientKeyError && (
//           <div className="bg-amber-50 dark:bg-amber-950/25 border-t border-amber-200 dark:border-amber-900/40 px-4 py-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
//             <span>⚠️</span>
//             <span>Recipient has not initialized end-to-end encryption keys yet. E2EE messaging is temporarily disabled.</span>
//           </div>
//         )}

//         {/* Input Form */}
//         <form
//           onSubmit={handleSubmit}
//           className="p-3 border-t bg-white/90 dark:bg-gray-800/90 backdrop-blur-md border-gray-200/80 dark:border-gray-700/80 flex items-center gap-2"
//         >
//           {!conversation?.isEncrypted && (
//             <label
//               className="cursor-pointer p-2.5 hover:bg-gray-100 dark:hover:bg-gray-700/80 rounded-full transition-colors"
//               title="Attach file"
//             >
//               <input
//                 type="file"
//                 className="hidden"
//                 onChange={(e) => setFile(e.target.files[0])}
//               />
//               <PaperClipIcon className="h-5 w-5 text-gray-500 dark:text-gray-400" />
//             </label>
//           )}

//           {file && (
//             <span className="text-xs bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 px-2.5 py-1 rounded-full font-medium truncate max-w-[140px] flex items-center gap-1">
//               📎 {file.name}
//             </span>
//           )}

//           <input
//             type="text"
//             placeholder={
//               conversation?.isEncrypted
//                 ? recipientKeyError
//                   ? "🔒 Recipient has not set up E2EE keys..."
//                   : encryptionReady
//                     ? "🔒 Type an encrypted message..."
//                     : "🔒 Initializing E2EE encryption..."
//                 : "Type a message..."
//             }
//             disabled={(conversation?.isEncrypted && !encryptionReady) || recipientKeyError}
//             value={text}
//             onChange={(e) => {
//               setText(e.target.value);
//               emitTyping();
//             }}
//             className="flex-1 border border-gray-200 dark:border-gray-700 rounded-full px-4 py-2.5 text-sm bg-gray-50 dark:bg-gray-900/90 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500 transition-all disabled:opacity-50"
//           />

//           {/* Schedule button */}
//           <button
//             type="button"
//             onClick={openScheduleModal}
//             disabled={recipientKeyError}
//             className="p-2.5 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700/80 text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors disabled:opacity-50"
//             title="Schedule message"
//           >
//             <ClockIcon className="h-5 w-5" />
//           </button>

//           <button
//             type="submit"
//             disabled={(!text.trim() && !file) || (conversation?.isEncrypted && !encryptionReady) || recipientKeyError}
//             className="p-2.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white rounded-full shadow-md hover:shadow-lg disabled:opacity-40 disabled:hover:from-blue-600 disabled:hover:to-indigo-600 transition-all active:scale-95"
//             title="Send Message"
//           >
//             <PaperAirplaneIcon className="h-5 w-5" />
//           </button>
//         </form>
//       </div>

//       {/* Thread Panel */}
//       {openThreadId && (
//         <div className="absolute inset-0 z-30 flex lg:static lg:inset-auto lg:flex-1 lg:max-w-md lg:border-l border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900">
//           <div className="absolute inset-0 bg-black/40 lg:hidden" onClick={closeThread}></div>
//           <div className="relative z-40 w-full max-w-md ml-auto lg:max-w-none lg:ml-0 shadow-xl lg:shadow-none">
//             <ThreadPanel
//               threadId={openThreadId}
//               onClose={closeThread}
//               conversationId={conversationId}
//               recipientId={recipientId}
//             />
//           </div>
//         </div>
//       )}

//       {/* Schedule Message Modal */}
//       <ScheduleMessageModal
//         isOpen={showScheduleModal}
//         onClose={handleScheduleClose}
//         conversationId={conversationId}
//         messageText={text}
//         file={file ? { url: null, meta: { originalName: file.name, size: file.size, mimeType: file.type } } : null}
//         replyTo={null}
//         mentions={[]}
//         existingMessage={editingScheduledMessage}
//       />

//       {/* Scheduled Messages Drawer */}
//       <ScheduledMessagesDrawer
//         isOpen={showScheduledDrawer}
//         onClose={() => setShowScheduledDrawer(false)}
//         onEdit={(msg) => {
//           setShowScheduledDrawer(false);
//           setEditingScheduledMessage(msg);
//           setShowScheduleModal(true);
//         }}
//       />
//     </div>
//   );
// }
import { useState, useEffect, useRef, memo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useMessages } from "@/features/chat/hooks/useMessages";
import { useTyping } from "@/features/chat/hooks/useTyping";
import { useAuth } from "@/hooks/useAuth";
import {
  PaperAirplaneIcon,
  PaperClipIcon,
  PhoneIcon,
  VideoCameraIcon,
  ChatBubbleLeftRightIcon,
  TrashIcon,
  ClockIcon,
  FaceSmileIcon,
  ArrowDownTrayIcon,
  PlusIcon,
  EllipsisHorizontalIcon
} from "@heroicons/react/24/outline";
import { useCall } from "@/features/calls/hooks/useCall";
import Spinner from "@/components/ui/Spinner";
import { getConversationById, deleteConversation } from "@/features/chat/api/conversations";
import { useEncryptionContext } from "@/context/EncryptionContext";
import { useDecryptedMessage } from "@/features/chat/hooks/useDecryptedMessage";
import { useChatStore } from "@/features/chat/store/chatStore";
import ThreadPanel from "@/features/chat/components/ThreadPanel";
import ReplyCounterBadge from "@/features/chat/components/ReplyCounterBadge";
import ScheduleMessageModal from "@/features/chat/components/ScheduleMessageModal";
import ScheduledMessagesDrawer from "@/features/chat/components/ScheduledMessagesDrawer";
import ScheduledBadge from "@/features/chat/components/ScheduledBadge";
import { useScheduledMessages } from "@/features/chat/hooks/useScheduledMessages";
import PreviewCard from "@/features/chat/components/URLPreview/PreviewCard";
import apiClient from "@/services/axios";

const DecryptedText = memo(({ msg, otherParticipantId }) => {
  const decrypted = useDecryptedMessage(msg, otherParticipantId);
  const displayText = msg.isEncrypted
    ? (decrypted ?? "🔒 Decrypting...")
    : (decrypted ?? msg.text ?? "");
  return (
    <>
      <p className="break-words whitespace-pre-wrap">{displayText}</p>
      {msg.isEncrypted && decrypted && <PreviewCard message={msg} decryptedText={decrypted} />}
    </>
  );
});
DecryptedText.displayName = "DecryptedText";

export default function DirectChatPage() {
  const { conversationId } = useParams();
  const { messages, loading, send, deleteMsg } = useMessages(conversationId);
  // CORRECTLY DESTRUCTURE isTyping from the hook
  const { isTyping, emitTyping } = useTyping(conversationId);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const { startCall } = useCall();
  const { user } = useAuth();
  const currentUserId = user?.id || user?._id;
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const [conversation, setConversation] = useState(null);
  const { encryptFor, ready: encryptionReady } = useEncryptionContext();

  const openThreadId = useChatStore((s) => s.openThreadId);
  const setOpenThreadId = useChatStore((s) => s.setOpenThreadId);
  const closeThread = useChatStore((s) => s.closeThread);

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showScheduledDrawer, setShowScheduledDrawer] = useState(false);
  const [editingScheduledMessage, setEditingScheduledMessage] = useState(null);
  const { pendingCount, refresh: refreshScheduled } = useScheduledMessages();
  const [recipientKeyError, setRecipientKeyError] = useState(false);

  const recipientUser = conversation?.participants?.find(
    (p) => String(p.user?._id || p.user) !== String(currentUserId)
  )?.user;
  const recipientId = recipientUser?._id || recipientUser?.id;
  const chatTitle = recipientUser?.displayName || "Direct Chat";

  useEffect(() => {
    let active = true;
    if (conversation?.isEncrypted && recipientId) {
      apiClient.get(`/keys/public/${recipientId}`)
        .then(({ data }) => { if (active) setRecipientKeyError(!data?.publicKey); })
        .catch((err) => { if (active && err.response?.status === 404) setRecipientKeyError(true); });
    } else {
      Promise.resolve().then(() => { if (active) setRecipientKeyError(false); });
    }
    return () => { active = false; };
  }, [conversation?.isEncrypted, recipientId]);

  useEffect(() => {
    if (conversationId) {
      getConversationById(conversationId)
        .then(setConversation)
        .catch((err) => console.error("Failed to fetch conversation info:", err));
      refreshScheduled();
    }
  }, [conversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;
    if (file) {
      const formData = new FormData();
      formData.append("conversationId", conversationId);
      formData.append("text", text);
      formData.append("file", file);
      formData.append("type", file.type.startsWith("image/") ? "image" : file.type.startsWith("video/") ? "video" : "file");
      send(formData);
    } else {
      if (conversation?.isEncrypted) {
        if (!encryptionReady) return;
        const recipient = conversation.participants?.find(
          (p) => String(p.user?._id || p.user) !== String(currentUserId)
        );
        const recipientId = recipient?.user?._id || recipient?.user;
        if (!recipientId) return;
        try {
          let sidecarPreview = null;
          const urlMatch = text.trim().match(/(https?:\/\/[^\s]+)/i);
          if (urlMatch) {
            try {
              const res = await apiClient.get(`/messages/fetch-preview?url=${encodeURIComponent(urlMatch[0])}`);
              if (res.data?.preview) sidecarPreview = res.data.preview;
            } catch (pErr) { console.warn("Sidecar preview failed:", pErr.message); }
          }
          const encryptedPayload = await encryptFor(recipientId, text.trim());
          send({ conversationId, isEncrypted: true, text: text.trim(), preview: sidecarPreview, ...encryptedPayload, replyTo: null });
        } catch (err) {
          console.warn("Encryption failed:", err.message);
          alert(err.message || "Failed to encrypt message. Recipient may not have initialized E2EE keys.");
          return;
        }
      } else {
        send({ text: text.trim(), replyTo: null });
      }
    }
    setText("");
    setFile(null);
  };

  const handleScheduleClose = (success) => {
    setShowScheduleModal(false);
    setEditingScheduledMessage(null);
    if (success) { setText(""); setFile(null); refreshScheduled(); }
  };

  const openScheduleModal = () => {
    if (!text.trim() && !file && !editingScheduledMessage) { alert("Please type a message or attach a file first."); return; }
    setShowScheduleModal(true);
  };

  if (loading && messages.length === 0) return <Spinner />;

  return (
    <div className="flex flex-col h-full bg-background relative">
      {/* Header - Matches Image Layout Exactly */}
      <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-surface shrink-0">
        <div className="flex items-center gap-4">
          <div className="relative">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center shadow-sm">
              {recipientUser?.avatar ? (
                <img src={recipientUser.avatar} alt="" className="w-full h-full rounded-full object-cover" />
              ) : (
                (chatTitle[0] || 'C').toUpperCase()
              )}
            </div>
            <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-surface"></span>
          </div>
          <div className="flex flex-col">
            <h2 className="font-semibold text-text text-sm leading-tight">{chatTitle}</h2>
            {/* Real Typing & Status Data */}
            <p className="text-[11px] text-muted">
              {isTyping ? "Typing..." : (recipientUser?.status || "Active now")}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <button className="p-2 rounded-full hover:bg-surface2 text-muted transition-colors">
            <ArrowDownTrayIcon className="h-5 w-5" />
          </button>
          <button className="p-2 rounded-full hover:bg-surface2 text-muted transition-colors">
            <PlusIcon className="h-5 w-5" />
          </button>
          <button className="p-2 rounded-full hover:bg-surface2 text-muted transition-colors">
            <EllipsisHorizontalIcon className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-4 chat-bg">
        {messages.length === 0 && !loading && (
          <div className="text-center py-12">
            <p className="text-muted">No messages yet. Say hello! 👋</p>
            {conversation?.isEncrypted && (
              <p className="text-xs text-muted mt-2">🔒 Messages are end-to-end encrypted.</p>
            )}
          </div>
        )}
        {messages.map((msg) => {
          const senderId = String(msg.sender?._id || msg.sender);
          const myId = String(currentUserId);
          const isMine = senderId === myId;

          return (
            <div key={msg._id} className={`flex items-end gap-2 ${isMine ? "justify-end" : "justify-start"}`}>
              {!isMine && (
                <div className="w-7 h-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-[10px] shrink-0 mb-1 shadow-sm">
                  {recipientUser?.avatar ? (
                    <img src={recipientUser.avatar} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    (chatTitle[0] || 'C').toUpperCase()
                  )}
                </div>
              )}

              <div className={`max-w-[75%] relative group transition-all duration-200
                ${isMine 
                  ? "bg-primary text-white rounded-2xl rounded-tr-xs px-4 py-2.5 shadow-sm"
                  : "bg-surface border border-border text-text rounded-2xl rounded-tl-xs px-4 py-2.5 shadow-sm"
                }`}
              >
                {/* Message Options */}
                {!msg.isDeleted && (
                  <div className={`absolute top-2 ${isMine ? "-left-10 flex-row-reverse" : "-right-10"} opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1`}>
                    <button onClick={() => setOpenThreadId(msg._id)} className="p-1.5 rounded-full bg-surface shadow-sm border border-border text-muted hover:text-primary transition-colors" title="Reply in Thread">
                      <ChatBubbleLeftRightIcon className="h-3.5 w-3.5" />
                    </button>
                    {isMine && (
                      <button onClick={() => deleteMsg(msg._id)} className="p-1.5 rounded-full bg-surface shadow-sm border border-border text-muted hover:text-red-500 transition-colors" title="Delete Message">
                        <TrashIcon className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                )}
                {msg.isDeleted ? (
                  <p className="italic text-xs opacity-75 flex items-center gap-1.5 py-1">🚫 This message was deleted</p>
                ) : msg.type === "text" || !msg.type ? (
                  <DecryptedText msg={msg} otherParticipantId={recipientId} />
                ) : msg.type === "image" ? (
                  <img src={msg.fileUrl} alt="shared" className="max-w-full rounded shadow-sm" />
                ) : msg.type === "video" ? (
                  <video src={msg.fileUrl} controls className="max-w-full rounded shadow-sm" />
                ) : msg.type === "file" ? (
                  <a href={msg.fileUrl} download className="text-primary hover:underline flex items-center gap-1">
                    📂 {msg.fileMeta?.originalName || "Download File"}
                  </a>
                ) : (
                  <DecryptedText msg={msg} otherParticipantId={recipientId} />
                )}

                {/* Your existing PreviewCard will correctly render the large grey video/link box */}
                {!msg.isDeleted && <PreviewCard message={msg} />}

                <div className="flex justify-between items-center gap-3 text-[10px] mt-2 pt-1 border-t border-white/10 opacity-70">
                  <span>
                    {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  {isMine && (
                    <span>
                      {msg.status === "read" ? "✓✓" : msg.status === "delivered" ? "✓✓" : msg.status === "sending" ? "⏳" : "✓"}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Form - Matches Image Layout Exactly */}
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
              emitTyping(); // Emit typing event to real socket/hook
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

      {/* Existing Modals and Drawers remain untouched */}
      {openThreadId && (
        <div className="absolute inset-0 z-30 flex lg:static lg:inset-auto lg:flex-1 lg:max-w-md lg:border-l border-border bg-surface">
          <div className="absolute inset-0 bg-black/40 lg:hidden" onClick={closeThread}></div>
          <div className="relative z-40 w-full max-w-md ml-auto lg:max-w-none lg:ml-0 shadow-xl lg:shadow-none">
            <ThreadPanel threadId={openThreadId} onClose={closeThread} conversationId={conversationId} recipientId={recipientId} />
          </div>
        </div>
      )}

      <ScheduleMessageModal isOpen={showScheduleModal} onClose={handleScheduleClose} conversationId={conversationId} messageText={text} file={file ? { url: null, meta: { originalName: file.name, size: file.size, mimeType: file.type } } : null} replyTo={null} mentions={[]} existingMessage={editingScheduledMessage} />
      <ScheduledMessagesDrawer isOpen={showScheduledDrawer} onClose={() => setShowScheduledDrawer(false)} onEdit={(msg) => { setShowScheduledDrawer(false); setEditingScheduledMessage(msg); setShowScheduleModal(true); }} />
    </div>
  );
}