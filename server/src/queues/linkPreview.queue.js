const { Queue } = require('bullmq');
const { redis } = require('../utils/redis');
const Message = require('../models/Message');
const { generatePreview } = require('../services/preview.service');
const { getIO } = require('../socket');

let linkPreviewQueue = null;
const isRedisDisabled = process.env.DISABLE_REDIS === 'true';

if (!isRedisDisabled && redis) {
  try {
    linkPreviewQueue = new Queue('linkPreviewQueue', { connection: redis });
  } catch (err) {
    console.warn('BullMQ LinkPreviewQueue initialization skipped:', err.message);
  }
}

/**
 * Direct inline preview generator (Fallback when BullMQ/Redis is inactive)
 */
const processPreviewDirectly = async ({ messageId, url, conversationId }) => {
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
    console.error('Direct link preview generation failed:', err);
    await Message.findByIdAndUpdate(messageId, { 'preview.status': 'FAILED' });
    const io = getIO();
    if (io) {
      io.to(conversationId).emit('message:preview', {
        messageId,
        preview: { status: 'FAILED', url },
      });
    }
  }
};

/**
 * High-resiliency preview enqueuer with fallback to direct async worker
 */
const enqueueOrProcessPreview = async ({ messageId, url, conversationId }) => {
  if (linkPreviewQueue && !isRedisDisabled) {
    try {
      await linkPreviewQueue.add('generatePreview', { messageId, url, conversationId });
      return;
    } catch (err) {
      console.warn('BullMQ enqueue failed, falling back to direct execution:', err.message);
    }
  }
  
  // Fallback to immediate background processing
  setImmediate(() => {
    processPreviewDirectly({ messageId, url, conversationId });
  });
};

module.exports = {
  linkPreviewQueue,
  enqueueOrProcessPreview,
  processPreviewDirectly,
};