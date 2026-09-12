// client/src/features/chat/hooks/useDecryptedMessage.js

import { useState, useEffect } from "react";
import { useEncryptionContext } from "@/context/EncryptionContext";
import { useAuthStore } from "@/store/authStore";

/**
 * Returns the plaintext of a message, decrypting it if necessary.
 *
 * @param {object} message - message object from the server
 * @param {string} otherParticipantId - ID of the other participant in the conversation
 * @returns {string|null} plaintext content (or null while decrypting)
 */
export function useDecryptedMessage(message, otherParticipantId) {
  const ctx = useEncryptionContext();
  const decrypt = ctx?.decrypt;
  const [decryptedText, setDecryptedText] = useState(null);
  const user = useAuthStore((s) => s.user);
  const currentUserId = user?._id || user?.id;

  useEffect(() => {
    // Only run the async decryption for encrypted messages
    if (!message?.isEncrypted) {
      setDecryptedText(null);
      return;
    }
    // Don't attempt decryption if the encryption hook isn't ready
    if (!decrypt) return;

    let cancelled = false;
    (async () => {
      try {
        const senderId = message.sender?._id || message.sender?.id || message.sender;
        const isMine = String(senderId) === String(currentUserId);
        
        let targetId = isMine ? otherParticipantId : null;
        if (isMine && !targetId && message.conversation?.participants) {
          const other = message.conversation.participants.find((p) => {
            const pId = p.user?._id || p.user?.id || p.user || p._id || p;
            return String(pId) !== String(currentUserId);
          });
          const otherUser = other?.user || other;
          targetId = otherUser?._id || otherUser?.id || (typeof otherUser === 'string' ? otherUser : null);
        }

        const text = await decrypt(
          {
            ciphertext: message.ciphertext,
            encryptedKey: message.encryptedKey,
            iv: message.iv,
            keyIv: message.keyIv,
            senderPublicKeyJwk: message.senderPublicKeyJwk,
          },
          targetId,
        );

        if (!cancelled) setDecryptedText(text);
      } catch (err) {
        console.warn('Decryption failed for message:', message?._id, err);
        if (!cancelled) setDecryptedText("🔒 Unable to decrypt");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    message?._id,
    message?.isEncrypted,
    message?.ciphertext,
    message?.encryptedKey,
    message?.iv,
    message?.keyIv,
    message?.senderPublicKeyJwk,
    message?.sender,
    decrypt,
    currentUserId,
    otherParticipantId
  ]);

  // For unencrypted messages, just return the text field directly
  if (!message?.isEncrypted) return message?.text ?? "";

  // For encrypted messages, return the decrypted text (or null while loading)
  return decryptedText;
}

