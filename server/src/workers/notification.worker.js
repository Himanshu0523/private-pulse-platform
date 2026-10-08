module.exports = {
  processNotificationJob: async (job) => {
    console.log('[Notification Worker] Processing job:', job?.id);
  },
};
