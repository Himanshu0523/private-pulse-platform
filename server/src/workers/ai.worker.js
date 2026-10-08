module.exports = {
  processAiJob: async (job) => {
    console.log('[AI Worker] Processing job:', job?.id);
  },
};
