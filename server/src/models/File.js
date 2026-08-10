const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    mimetype: { type: String, required: true },
    size: { type: Number, required: true },

    // R2 specific
    r2Key: { type: String, required: true, unique: true }, // e.g., "users/{userId}/files/{fileId}/filename.jpg"
    r2ThumbnailKey: { type: String },                      // optional

    uploader: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },

    description: { type: String, default: '' },

    // Upload status
    status: {
      type: String,
      enum: ['uploading', 'processing', 'ready', 'failed'],
      default: 'uploading',
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      default: null, // can be null for legacy data
    },
  },
  { timestamps: true }
);

fileSchema.index({ conversation: 1, createdAt: -1 });
fileSchema.index({ uploader: 1 });

module.exports = mongoose.model('File', fileSchema);