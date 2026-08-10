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
    if (!message.isEncrypted) return;
    // Don't attempt decryption if the encryption hook isn't ready
    if (!decrypt) return;

    let cancelled = false;
    (async () => {
      try {
        const senderId = message.sender?._id || message.sender;
        const isMine = String(senderId) === String(currentUserId);
        const decryptTargetId = isMine ? otherParticipantId : null;

        const text = await decrypt(
          {
            ciphertext: message.ciphertext, // base64 from server
            encryptedKey: message.encryptedKey,
            iv: message.iv,
            keyIv: message.keyIv,
            senderPublicKeyJwk: message.senderPublicKeyJwk,
          },
          decryptTargetId,
        );

        if (!cancelled) setDecryptedText(text);
      } catch {
        if (!cancelled) setDecryptedText("🔒 Unable to decrypt");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [message, decrypt, currentUserId, otherParticipantId]);

  // For unencrypted messages, just return the text field directly
  if (!message.isEncrypted) return message.text ?? "";

  // For encrypted messages, return the decrypted text (or null while loading)
  return decryptedText;
}
