module.exports = {
  processTranscriptionJob: async (job) => {
    console.log('[Transcription Worker] Processing transcription job:', job?.id);
  },
};
