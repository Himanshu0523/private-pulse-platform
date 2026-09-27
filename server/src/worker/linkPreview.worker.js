const { Worker } = require('bullmq');
const { redis } = require('../utils/redis');
const Message = require('../models/Message');
const { generatePreview } = require('../services/preview.service');
const { getIO } = require('../socket');

let worker = null;

if (process.env.DISABLE_REDIS !== 'true' && redis) {
  try {
    worker = new Worker(
      'linkPreviewQueue',
      async (job) => {
        const { messageId, url, conversationId } = job.data;

        try {
          await Message.findByIdAndUpdate(messageId, { 'preview.status': 'PROCESSING' });

          const preview = await generatePreview(url);
          await Message.findByIdAndUpdate(messageId, {
            $set: {
              'preview.status': 'READY',
              'preview.url': preview.url,
              'preview.title': preview.title,
              'preview.description': preview.description,
              'preview.image': preview.image,
              'preview.favicon': preview.favicon,
              'preview.siteName': preview.siteName,
              'preview.provider': preview.provider,
              'preview.metadata': preview.extraData,
              'preview.generatedAt': preview.generatedAt,
            },
          });

          // Emit socket event
          const io = getIO();
          if (io) {
            io.to(conversationId).emit('message:preview', {
              messageId,
              preview: {
                status: 'READY',
                url: preview.url,
                title: preview.title,
                description: preview.description,
                image: preview.image,
                favicon: preview.favicon,
                siteName: preview.siteName,
                provider: preview.provider,
                metadata: preview.extraData,
              },
            });
          }
        } catch (err) {
          console.error('Preview generation failed:', err);
          await Message.findByIdAndUpdate(messageId, { 'preview.status': 'FAILED' });
          const io = getIO();
          if (io) {
            io.to(conversationId).emit('message:preview', {
              messageId,
              preview: { status: 'FAILED', url },
            });
          }
        }
      },
      { connection: redis }
    );
  } catch (err) {
    console.warn('BullMQ LinkPreview Worker skipped initialization:', err.message);
  }
}

module.exports = worker;