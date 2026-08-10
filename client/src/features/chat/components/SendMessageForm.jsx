import { useState } from 'react';
import { useSendMessage } from '@/features/chat/hooks/useSendMessage';
import { useTyping } from '@/features/chat/hooks/useTyping';
import { useEncryptionContext } from '@/context/EncryptionContext';
import { useAuthStore } from '@/store/authStore';

export default function SendMessageForm({ conversationId, conversation }) {
  const [content, setContent] = useState('');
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
    <form onSubmit={handleSubmit} className="border-t p-3 flex gap-2">
      <input
        type="text"
        value={content}
        onChange={(e) => {
          setContent(e.target.value);
          handleTyping();
        }}
        placeholder={conversation?.isEncrypted ? '🔒 Encrypted message...' : 'Type a message...'}
        className="flex-1 border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:bg-gray-800 dark:border-gray-600"
      />
      <button
        type="submit"
        className="bg-primary-600 text-white px-4 py-2 rounded-md text-sm hover:bg-primary-700"
      >
        Send
      </button>
    </form>
  );
}