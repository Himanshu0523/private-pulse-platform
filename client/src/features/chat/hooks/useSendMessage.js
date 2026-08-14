import { useCallback } from 'react';
import { useSocket } from '@/hooks/useSocket';
import { sendMessageHTTP } from '@/features/chat/api/messages';
import EVENTS from '@/constants/socketEvents';
import { buildBlindIndexes, getOrCreateWorkspaceHmacKey } from '@/utils/crypto';

/**
 * Generates blind search indexes for a message body.
 * Runs entirely client-side using the workspace-specific HMAC key.
 * Returns an empty array if no workspaceId or if crypto fails.
 *
 * @param {string} text - Plaintext message body (before encryption)
 * @param {string|null} workspaceId - Current workspace ID (null for DMs)
 * @returns {Promise<string[]>} Array of 64-char hex blind hash tokens
 */
async function generateBlindIndexes(text, workspaceId) {
  if (!text || !workspaceId) return [];
  try {
    const hmacKey = await getOrCreateWorkspaceHmacKey(workspaceId);
    return buildBlindIndexes(text, hmacKey);
  } catch (err) {
    // Non-fatal: degrade gracefully — message still sends, just not searchable
    console.warn('[BlindIndex] Failed to generate blind indexes:', err);
    return [];
  }
}

export function useSendMessage(conversationId, workspaceId = null) {
  const socket = useSocket();

  const sendMessage = useCallback(async (content, replyTo = null) => {
    if (!conversationId || !content) return;

    const isString = typeof content === 'string';
    const textContent = isString ? content.trim() : content.text?.trim() || '';

    if (isString && !textContent) return;

    const clientMessageId = crypto.randomUUID
      ? crypto.randomUUID()
      : `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

    // Generate blind indexes from plaintext BEFORE it goes into the payload
    // (after this point the text may be encrypted by the socket middleware)
    const blindIndexes = await generateBlindIndexes(textContent, workspaceId);

    const payload = isString
      ? { conversationId, text: textContent, replyTo, clientMessageId, blindIndexes }
      : { conversationId, replyTo, clientMessageId, blindIndexes, ...content };

    // If workspace context is present, attach it so the buffer service can persist it
    if (workspaceId) payload.workspace = workspaceId;

    if (socket?.connected) {
      socket.emit(EVENTS.SEND_MESSAGE, payload);
    } else {
      // Fallback to HTTP when socket is disconnected
      try {
        await sendMessageHTTP(payload);
      } catch (err) {
        console.error('Failed to send message via HTTP:', err);
      }
    }
  }, [conversationId, workspaceId, socket]);

  return sendMessage;
}