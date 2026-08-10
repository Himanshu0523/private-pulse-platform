const cron = require('node-cron');
const ScheduledMessageService = require('../services/scheduledMessage.service');
const Conversation = require('../models/Conversation');
const ScheduledMessage = require('../models/ScheduledMessage');

function startMessageQueueWorker(io) {
  if (!io) {
    console.error('❌ messageQueueWorker: Socket.IO instance not provided');
    return;
  }

  const job = cron.schedule('*/30 * * * * *', async () => {
    try {
      const dueMessages = await ScheduledMessageService.getDueMessages(50);
      if (dueMessages.length === 0) return;

      console.log(`⏰ Processing ${dueMessages.length} scheduled message(s)...`);

      for (const scheduled of dueMessages) {
        try {
          const liveMessage = await ScheduledMessageService.processScheduledMessage(scheduled._id);

          if (liveMessage) {
            const conversationId = liveMessage.conversation._id || liveMessage.conversation;

            // 1. Broadcast live message to conversation room
            io.to(conversationId.toString()).emit('receiveMessage', liveMessage);

            // 2. Send to individual participants for real-time sidebar & unread updates
            const conversation = await Conversation.findById(conversationId).select('participants lastMessage').lean();
            if (conversation) {
              await Conversation.findByIdAndUpdate(conversationId, {
                lastMessage: {
                  text: liveMessage.text?.substring(0, 100) || '📎 File',
                  sender: liveMessage.sender._id,
                  createdAt: liveMessage.createdAt,
                },
              });

              conversation.participants.forEach(p => {
                const participantId = p.user.toString();
                if (participantId !== liveMessage.sender._id.toString()) {
                  io.to(`user:${participantId}`).emit('receiveMessage', liveMessage);
                }
              });
            }

            // 3. Notify sender's client so pending drawer auto-removes the sent message
            io.to(`user:${liveMessage.sender._id.toString()}`).emit('scheduled-message:sent', {
              scheduledId: scheduled._id,
              liveMessage,
            });

            console.log(`✅ Sent scheduled message ${scheduled._id} → conversation ${conversationId}`);
          } else {
            const updated = await ScheduledMessage.findById(scheduled._id).lean();
            if (updated && updated.status === 'FAILED') {
              io.to(`user:${updated.sender.toString()}`).emit('scheduled-message:failed', {
                scheduledId: scheduled._id,
                error: updated.failureReason,
              });
            }
          }
        } catch (err) {
          console.error(`❌ Error processing scheduled message ${scheduled._id}:`, err);
        }
      }
    } catch (err) {
      console.error('❌ Message queue worker error:', err);
    }
  });

  console.log('🕒 Scheduled message worker started (every 30s)');
  return job;
}

module.exports = { startMessageQueueWorker };