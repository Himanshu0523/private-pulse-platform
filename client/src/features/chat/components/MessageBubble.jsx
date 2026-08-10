// components/MessageBubble.tsx
import { useAuthStore } from '@/store/authStore';
import { useDecryptedMessage } from '@/features/chat/hooks/useDecryptedMessage';
import { Check, CheckCheck } from 'lucide-react';

export default function MessageBubble({ message }) {
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?._id || user?.id;
  
  // Check ownership
  const isOwn = String(message.sender?._id || message.sender) === String(currentUserId);
  
  // Decrypt message text
  const displayText = useDecryptedMessage(message);
  
  // Sender details for incoming messages (Avatar, Initial)
  const sender = message.sender || {};
  const avatarUrl = sender.avatar;
  const avatarInitial = (sender.displayName || sender.email || 'U')[0].toUpperCase();

  // Timestamp Formatting
  const formattedTime = message.createdAt 
    ? new Date(message.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    : '';

  // Read Receipts logic (Check if message is read by the other party)
  // Adjust this based on your actual API response (e.g. `message.readBy` array)
  const isRead = Array.isArray(message.readBy) && message.readBy.length > 0;

  // Link Preview Detection & State
  const urlMatch = displayText.match(/(https?:\/\/[^\s]+)/g);
  const detectedUrl = urlMatch ? urlMatch[0] : null;
  
  // Simulating a "Failed to load preview" state for the demo (You can pass this down via message or state)
  const linkPreviewError = true; // Set to false if preview loads successfully
  const linkDescription = "Join my meeting: Aman's Instant Meeting...";

  if (message.isDeleted) return <div className="text-[#8696a0] text-sm italic px-4 py-1">Message deleted</div>;

  return (
    <div className={`flex w-full mb-1 gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
      
      {/* Incoming Avatar (Only shown on the left for other users) */}
      {!isOwn && (
        <div className="w-10 h-10 rounded-full bg-[#2a3942] flex items-center justify-center flex-shrink-0 mt-1 overflow-hidden">
          {avatarUrl ? (
            <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <span className="text-[#e9edef] text-sm font-medium">{avatarInitial}</span>
          )}
        </div>
      )}

      {/* The Message Bubble */}
      <div
        className={`
          relative px-4 py-2.5 shadow-sm flex flex-col max-w-[75%] sm:max-w-[60%]
          ${isOwn 
            ? 'bg-[#27d49e] text-[#111b21] rounded-2xl rounded-br-md' 
            : 'bg-[#1f2a3a] text-[#e9edef] rounded-2xl rounded-bl-md'
          }
        `}
      >
        {/* Main Message Text */}
        <div className="text-[15px] font-normal leading-relaxed break-words whitespace-pre-wrap mb-1">
          {displayText}
        </div>

        {/* Rich Link Preview Card (Only renders if a URL is detected) */}
        {detectedUrl && (
          <div className="mt-2 bg-[#111b21]/60 backdrop-blur-sm p-3 rounded-lg border border-white/5 flex flex-col gap-2 max-w-full">
            <p className="text-xs text-[#aebac1] line-clamp-2 mb-1">
              {linkDescription || detectedUrl}
            </p>
            
            {/* Action Buttons when preview fails (as shown in your screenshot) */}
            {linkPreviewError && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] text-red-400 flex-1 truncate">
                  Failed to load preview
                </span>
                <a 
                  href={detectedUrl} 
                  target="_blank" 
                  rel="noreferrer"
                  className="bg-[#2a3942] text-[#e9edef] text-[11px] px-3 py-1.5 rounded-md hover:bg-[#3b5361] transition-colors font-medium"
                >
                  Open Link
                </a>
                <button 
                  className="bg-[#d93b3b] text-white text-[11px] px-3 py-1.5 rounded-md hover:bg-[#c23030] transition-colors font-medium"
                >
                  Retry
                </button>
              </div>
            )}
          </div>
        )}

        {/* Footer: Timestamp & Read Receipts */}
        <div className={`flex justify-end items-center gap-1 mt-1 ${isOwn ? 'text-[#111b21]/70' : 'text-[#e9edef]/60'}`}>
          <span className="text-[10px] font-medium whitespace-nowrap">
            {formattedTime}
          </span>
          {isOwn && (
            <div className="flex items-center pb-0.5">
              {isRead ? (
                <CheckCheck className="h-4 w-4 text-[#111b21]/80" strokeWidth={2.5} />
              ) : (
                <Check className="h-4 w-4 text-[#111b21]/80" strokeWidth={2.5} />
              )}
            </div>
          )}
        </div>

        {/* Reactions (Kept from your existing code, now positioned nicely) */}
        {message.reactions?.length > 0 && (
          <div className="flex gap-1 mt-1 -mb-1">
            {message.reactions.map((r, i) => (
              <span key={i} className="text-xs bg-white/20 px-1.5 py-0.5 rounded-full shadow-sm">
                {r.emoji}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Outgoing spacer to maintain alignment (Only if needed) */}
      {isOwn && <div className="w-10 flex-shrink-0" />}
    </div>
  );
}