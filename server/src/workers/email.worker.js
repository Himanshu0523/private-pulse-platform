module.exports = {
  processEmailJob: async (job) => {
    console.log('[Email Worker] Processing job:', job?.id);
  },
};
