const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },
    gridFsId: { type: mongoose.Schema.Types.ObjectId, required: true }, // ID in GridFS
    uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
    // optional
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

fileSchema.index({ conversation: 1, createdAt: -1 });
fileSchema.index({ uploader: 1 });

module.exports = mongoose.model('File', fileSchema);