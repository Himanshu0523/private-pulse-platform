// components/MessageBubble.tsx
import { useState, useRef } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useDecryptedMessage } from '@/features/chat/hooks/useDecryptedMessage';
import { Check, CheckCheck, Sparkles, Bot, ShieldCheck, Play, Pause, Mic, FileText, Download, ExternalLink, Image as ImageIcon, Film } from 'lucide-react';
import PollCard from './PollCard';
import IntegrationEventMessage from '@/features/integrations/components/IntegrationEventMessage';

export default function MessageBubble({ message }) {
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?._id || user?.id;

  const isIntegration = message.senderType === 'INTEGRATION' || Boolean(message.integrationMeta);
  const isAi = !isIntegration && (message.senderType === 'AI_COPILOT' || message.aiCopilotMeta?.isAiGenerated);
  const isSystem = !isIntegration && message.senderType === 'SYSTEM';

  // Check ownership (AI and System messages are never "own" messages)
  const isOwn = !isAi && !isSystem && String(message.sender?._id || message.sender) === String(currentUserId);
  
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
  const isRead = Array.isArray(message.readBy) && message.readBy.length > 0;

  // Link Preview Detection & State
  const urlMatch = displayText ? displayText.match(/(https?:\/\/[^\s]+)/g) : null;
  const detectedUrl = urlMatch ? urlMatch[0] : null;
  
  const linkPreviewError = true;
  const linkDescription = "Join my meeting: Aman's Instant Meeting...";

  if (message.isDeleted) return <div className="text-[#8696a0] text-sm italic px-4 py-1">Message deleted</div>;

  if (isIntegration) {
    return (
      <div className="flex w-full my-2 justify-start px-2">
        <IntegrationEventMessage message={message} />
      </div>
    );
  }

  if (isSystem) {
    return (
      <div className="flex w-full my-3 justify-center px-4">
        <div className="bg-surface2/80 dark:bg-surface2/90 border border-border/80 text-text text-xs rounded-2xl p-3.5 shadow-md max-w-md w-full backdrop-blur-md">
          <div className="whitespace-pre-wrap leading-relaxed font-sans font-normal">
            {displayText}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex w-full mb-1 gap-2 ${isOwn ? 'justify-end' : 'justify-start'}`}>
      
      {/* Incoming / AI Avatar */}
      {!isOwn && (
        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 mt-1 overflow-hidden shadow-sm ${
          isAi ? 'bg-gradient-to-tr from-purple-600 to-indigo-500 text-white' : 'bg-[#2a3942]'
        }`}>
          {isAi ? (
            <Bot className="w-5 h-5" />
          ) : avatarUrl ? (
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
            : isAi
              ? 'bg-gradient-to-br from-[#1e1b4b] via-[#2e1065] to-[#1e1b4b] text-[#f3e8ff] rounded-2xl rounded-bl-md border border-purple-500/30 shadow-indigo-950/40 shadow-lg'
              : 'bg-[#1f2a3a] text-[#e9edef] rounded-2xl rounded-bl-md'
          }
        `}
      >
        {/* AI Copilot Badge */}
        {isAi && (
          <div className="flex items-center justify-between gap-2 border-b border-purple-500/20 pb-1.5 mb-1.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-purple-300">
              <Sparkles className="w-3.5 h-3.5 text-purple-400 animate-pulse" />
              <span>AI Copilot</span>
              {message.aiCopilotMeta?.modelUsed && (
                <span className="text-[10px] text-purple-400/70 font-mono font-normal">
                  ({message.aiCopilotMeta.modelUsed})
                </span>
              )}
            </div>
            {message.aiCopilotMeta?.maskedPiiCount > 0 && (
              <div className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-950/60 px-1.5 py-0.5 rounded border border-emerald-500/30" title={`${message.aiCopilotMeta.maskedPiiCount} PII entities masked before processing`}>
                <ShieldCheck className="w-3 h-3" />
                <span>{message.aiCopilotMeta.maskedPiiCount} PII Masked</span>
              </div>
            )}
          </div>
        )}
        {/* Message Content: Voice vs Poll vs File Attachment vs Text */}
        {message.type === 'voice' && message.fileUrl ? (
          <VoiceMessagePlayer url={message.fileUrl} duration={message.fileMeta?.duration} isOwn={isOwn} />
        ) : message.type === 'poll' || message.poll || message.pollId ? (
          <PollCard
            pollId={message.poll?._id || message.poll || message.pollId}
            conversationId={message.conversation}
            initialPoll={typeof message.poll === 'object' ? message.poll : null}
          />
        ) : (
          <div>
            {/* File / Media Attachment Card */}
            {message.fileUrl && (
              <FileAttachmentCard fileUrl={message.fileUrl} fileMeta={message.fileMeta} isOwn={isOwn} />
            )}

            {/* Main Message Text */}
            {displayText && (
              <div className="text-[15px] font-normal leading-relaxed break-words whitespace-pre-wrap mb-1">
                {displayText}
              </div>
            )}
          </div>
        )}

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

/**
 * VoiceMessagePlayer — inline audio player for voice messages in the bubble.
 */
function VoiceMessagePlayer({ url, duration, isOwn }) {
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const audioRef = useRef(null);

  const fmt = (s) => {
    const n = Math.round(s || 0);
    return `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
  };

  const toggle = () => {
    if (!audioRef.current) return;
    if (playing) {
      audioRef.current.pause();
      setPlaying(false);
    } else {
      audioRef.current.play();
      setPlaying(true);
    }
  };

  return (
    <div className="flex items-center gap-2.5 min-w-[180px] mb-1 py-0.5">
      <audio
        ref={audioRef}
        src={url}
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          setProgress(el.duration ? (el.currentTime / el.duration) * 100 : 0);
        }}
        onEnded={() => { setPlaying(false); setProgress(0); }}
        className="hidden"
      />

      {/* Play/Pause button */}
      <button
        type="button"
        onClick={toggle}
        className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-all ${
          isOwn
            ? 'bg-[#111b21]/20 hover:bg-[#111b21]/30'
            : 'bg-indigo-500/20 hover:bg-indigo-500/30'
        }`}
      >
        {playing
          ? <Pause className="w-3.5 h-3.5 fill-current" />
          : <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
        }
      </button>

      {/* Waveform-style progress bar */}
      <div className="flex-1 flex flex-col gap-1">
        <div className="relative h-1.5 rounded-full bg-current/20 overflow-hidden">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-current/60 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="flex items-center gap-1 opacity-70">
          <Mic className="w-2.5 h-2.5" />
          <span className="text-[10px] font-mono">{fmt(duration)}</span>
        </div>
      </div>
    </div>
  );
}

/**
 * FileAttachmentCard — renders images, videos, and generic file attachments nicely.
 */
function FileAttachmentCard({ fileUrl, fileMeta = {}, isOwn }) {
  const mimeType = fileMeta.mimeType || '';
  const originalName = fileMeta.originalName || fileUrl.split('/').pop() || 'Attachment';
  const sizeKb = fileMeta.size ? (fileMeta.size / 1024).toFixed(1) + ' KB' : null;

  const isImage = mimeType.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(fileUrl);
  const isVideo = mimeType.startsWith('video/') || /\.(mp4|webm|mov)$/i.test(fileUrl);

  if (isImage) {
    return (
      <div className="my-1.5 overflow-hidden rounded-xl border border-black/10 dark:border-white/10 max-w-sm">
        <a href={fileUrl} target="_blank" rel="noreferrer" className="block relative group">
          <img
            src={fileUrl}
            alt={originalName}
            className="max-h-64 w-full object-cover rounded-xl transition-transform duration-200 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white">
            <ExternalLink className="w-5 h-5" />
          </div>
        </a>
      </div>
    );
  }

  if (isVideo) {
    return (
      <div className="my-1.5 overflow-hidden rounded-xl border border-black/10 dark:border-white/10 max-w-sm">
        <video src={fileUrl} controls className="max-h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className={`my-1.5 p-3 rounded-xl border flex items-center justify-between gap-3 ${
      isOwn
        ? 'bg-black/10 border-black/10 text-slate-900'
        : 'bg-white/10 border-white/10 text-white'
    }`}>
      <div className="flex items-center gap-2.5 min-w-0 flex-1">
        <div className="p-2 rounded-lg bg-current/10 shrink-0">
          <FileText className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold truncate leading-snug">{originalName}</p>
          {sizeKb && <p className="text-[10px] opacity-70 mt-0.5 font-mono">{sizeKb}</p>}
        </div>
      </div>
      <a
        href={fileUrl}
        target="_blank"
        rel="noreferrer"
        download={originalName}
        className="p-1.5 rounded-lg bg-current/15 hover:bg-current/25 transition-colors shrink-0"
        title="Download file"
      >
        <Download className="w-4 h-4" />
      </a>
    </div>
  );
}