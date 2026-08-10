const mongoose = require('mongoose');

const transcriptSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true, index: true },
    speakerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    speakerName: { type: String, required: true },
    text: { type: String, required: true },
    confidence: { type: Number, default: 1.0 },
    startTime: { type: Number }, // in seconds
    endTime: { type: Number },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transcript', transcriptSchema);