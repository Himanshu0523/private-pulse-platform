module.exports = {
  processFileJob: async (job) => {
    console.log('[File Worker] Processing file job:', job?.id);
  },
};
