import { Reply } from 'lucide-react';
import { clsx } from 'clsx';

export default function MessageBubble({ message, isMe, onReply }) {
  return (
    <div className={clsx("group flex w-full flex-col gap-1", isMe ? "items-end" : "items-start")}>
      
      {/* Sender Name & Time */}
      <div className="flex items-baseline gap-2 px-1">
        {!isMe && <span className="text-xs font-semibold text-text">{message.senderName}</span>}
        <span className="text-[10px] text-muted">{message.timestamp || '10:42 AM'}</span>
      </div>

      {/* Message Content Container */}
      <div className={clsx(
        "relative flex max-w-[85%] flex-col rounded-2xl px-4 py-2 text-sm shadow-sm",
        isMe 
          ? "rounded-tr-sm bg-primary text-white" 
          : "rounded-tl-sm border border-border bg-surface2 text-text"
      )}>
        
        {/* Reply Context (If this message is replying to another) */}
        {message.replyTo && (
          <div className={clsx(
            "mb-2 flex items-center gap-2 rounded-lg p-2 text-xs opacity-90",
            isMe ? "bg-white/20 text-white" : "bg-surface border border-border text-muted"
          )}>
            <div className="flex-1 truncate">
              <span className="font-semibold block mb-0.5">{message.replyTo.senderName}</span>
              <span className="truncate">{message.replyTo.text || message.replyTo.content}</span>
            </div>
          </div>
        )}

        {/* Actual Message Text */}
        <p className="leading-relaxed">{message.text || message.content}</p>

        {/* Hover Action: Reply Button */}
        <button 
          onClick={() => onReply(message)}
          className={clsx(
            "absolute top-1/2 -translate-y-1/2 rounded-full p-1.5 opacity-0 shadow-md transition-all hover:scale-110 group-hover:opacity-100",
            isMe 
              ? "-left-10 bg-surface text-text hover:text-primary" 
              : "-right-10 bg-surface text-text hover:text-primary"
          )}
        >
          <Reply className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}