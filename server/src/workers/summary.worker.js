module.exports = {
  processSummaryJob: async (job) => {
    console.log('[Summary Worker] Processing summary job:', job?.id);
  },
};
