/**
 * Send Message Use Case
 * Orchestrates business rules, persistence, and real-time socket notifications for message dispatch.
 */

const { validateMessageContent } = require('../domain/message.rules');
const messageRepository = require('../infrastructure/message.repository');
const { getIO } = require('../../../socket');

class SendMessageUseCase {
  async execute({ senderId, conversationId, content, attachments = [], parentMessageId = null }) {
    // 1. Domain Validation
    const validation = validateMessageContent(content);
    if (!validation.valid && attachments.length === 0) {
      throw new Error(validation.error || 'Message content or attachment is required');
    }

    // 2. Persist Message via Repository
    const messageData = {
      sender: senderId,
      conversation: conversationId,
      content,
      attachments,
      parentMessage: parentMessageId,
      createdAt: new Date(),
    };

    const savedMessage = await messageRepository.createMessage(messageData);

    // 3. Real-Time Event Dispatch via Socket.IO Redis Adapter
    try {
      const io = getIO();
      if (io) {
        io.to(conversationId.toString()).emit('new_message', savedMessage);
      }
    } catch (socketErr) {
      console.warn('[SendMessageUseCase] Socket event dispatch warning:', socketErr.message);
    }

    return savedMessage;
  }
}

module.exports = new SendMessageUseCase();
