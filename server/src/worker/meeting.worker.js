import { Worker } from 'bullmq';
import { extractAndSaveActionItems } from '../services/actionItem.service.js';

const redisConnection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
  password: process.env.REDIS_PASSWORD || undefined,
};

export const startMeetingWorker = (io) => {
  const worker = new Worker(
    'meeting-processing',
    async (job) => {
      const { roomId, combinedText, assignedById, participants } = job.data;
      
      console.log(`Processing action items for room ${roomId} via background worker...`);
      
      const actionItems = await extractAndSaveActionItems(
        roomId,
        combinedText,
        assignedById,
        participants
      );

      if (actionItems && actionItems.length > 0) {
        io.to(`room:${roomId}`).emit('meeting:actionItems', actionItems);
      }

      return { processed: true, count: actionItems.length };
    },
    { connection: redisConnection }
  );

  worker.on('completed', (job) => {
    console.log(`Meeting job ${job.id} completed successfully.`);
  });

  worker.on('failed', (job, err) => {
    console.error(`Meeting job ${job.id} failed with error:`, err);
  });

  return worker;
};