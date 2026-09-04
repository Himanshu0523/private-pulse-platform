import { useState } from 'react';
import { useSendMessage } from '@/features/chat/hooks/useSendMessage';
import { useTyping } from '@/features/chat/hooks/useTyping';
import { useEncryptionContext } from '@/context/EncryptionContext';
import { useAuthStore } from '@/store/authStore';
import SmartCompose from './SmartCompose';
import VoiceRecorder from './VoiceRecorder';
import CreatePollModal from './CreatePollModal';
import { BarChart3, SendHorizontal, Lock } from 'lucide-react';

export default function SendMessageForm({ conversationId, conversation }) {
  const [content, setContent] = useState('');
  const [showPollModal, setShowPollModal] = useState(false);
  const sendMessage = useSendMessage(conversationId);
  const handleTyping = useTyping(conversationId);
  const { encryptFor, ready: encryptionReady } = useEncryptionContext();
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?._id || user?.id;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;

    const isEncrypted = conversation?.isEncrypted;

    if (isEncrypted) {
      if (!encryptionReady) {
        console.error('Encryption not ready — keys not loaded');
        return;
      }

      // Find the other participant in a direct chat
      const recipient = conversation.participants?.find(
        (p) => {
          const pId = p.user?._id || p.user;
          return String(pId) !== String(currentUserId);
        }
      );
      const recipientId = recipient?.user?._id || recipient?.user;

      if (!recipientId) {
        console.error('Cannot encrypt: no recipient found');
        return;
      }

      try {
        const encryptedPayload = await encryptFor(recipientId, content);
        sendMessage({
          isEncrypted: true,
          ...encryptedPayload,
        });
      } catch (err) {
        console.error('Encryption failed:', err);
        return;
      }
    } else {
      sendMessage(content);
    }

    setContent('');
  };

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="p-3 bg-surface/80 dark:bg-surface/90 backdrop-blur-md border-t border-border/80 flex items-center gap-2 transition-all duration-200"
      >
        <div className="relative flex-1 flex items-center">
          <input
            type="text"
            value={content}
            onChange={(e) => {
              setContent(e.target.value);
              handleTyping();
            }}
            placeholder={conversation?.isEncrypted ? '🔒 End-to-end encrypted message...' : 'Type a message...'}
            className="w-full bg-surface2/60 dark:bg-surface2/70 border border-border/80 rounded-2xl px-4 py-2.5 text-sm text-text placeholder:text-muted/60 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200 shadow-inner"
          />

          {/* AI Smart Compose Button floating inside/beside input */}
          <div className="absolute right-2 flex items-center gap-1">
            <SmartCompose
              message={content}
              onInsert={(text) => setContent(text)}
            />
          </div>
        </div>

        {/* Action Buttons Toolbar */}
        <div className="flex items-center gap-1">
          {/* Voice Recorder Button */}
          {!conversation?.isEncrypted && (
            <VoiceRecorder conversationId={conversationId} />
          )}

          {/* Poll Button */}
          {!conversation?.isEncrypted && (
            <button
              type="button"
              onClick={() => setShowPollModal(true)}
              title="Create a Poll or Survey"
              className="p-2.5 rounded-xl text-muted hover:text-indigo-400 hover:bg-indigo-500/15 border border-transparent hover:border-indigo-500/30 transition-all duration-200 active:scale-95 group relative"
            >
              <BarChart3 className="w-4 h-4 transition-transform group-hover:scale-110" />
            </button>
          )}

          {/* Send Button */}
          <button
            type="submit"
            disabled={!content.trim()}
            className="p-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white font-medium transition-all duration-200 shadow-md hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 flex items-center justify-center shrink-0"
            title="Send Message"
          >
            <SendHorizontal className="w-4 h-4" />
          </button>
        </div>
      </form>

    {/* Create Poll Modal */}
    {showPollModal && (
      <CreatePollModal
        conversationId={conversationId}
        onClose={() => setShowPollModal(false)}
        onCreated={(pollData) => {
          sendMessage({
            type: 'poll',
            poll: pollData._id,
            pollId: pollData._id,
            text: `📊 Poll: ${pollData.question}`,
          });
          setShowPollModal(false);
        }}
      />
    )}
  </>
  );
}