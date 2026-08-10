const mongoose = require('mongoose');

const knowledgeArticleSchema = new mongoose.Schema(
  {
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      required: false,
    },
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: false,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: ['Decisions', 'Processes', 'Lessons Learned', 'FAQs', 'Code Snippets'],
      default: 'Decisions',
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    summary: {
      type: String,
      default: '',
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    contributors: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        name: String,
        messageCount: { type: Number, default: 1 },
        score: { type: Number, default: 10 },
      },
    ],
    sourceMessages: [
      {
        messageId: { type: mongoose.Schema.Types.ObjectId, ref: 'Message' },
        senderName: String,
        snippet: String,
        timestamp: Date,
      },
    ],
    relatedArticleIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'KnowledgeArticle',
      },
    ],
    isDeprecated: {
      type: Boolean,
      default: false,
    },
    deprecationReason: {
      type: String,
      default: '',
    },
    deprecationAlert: {
      type: String,
      default: '',
    },
    lastVerifiedAt: {
      type: Date,
      default: Date.now,
    },
    indexedSizeBytes: {
      type: Number,
      default: 0,
    },
    createdMonth: {
      type: String,
      default: () => new Date().toISOString().substring(0, 7), // YYYY-MM
    },
    codeSnippetLanguage: {
      type: String,
      default: 'javascript',
    },
  },
  { timestamps: true }
);

knowledgeArticleSchema.index({ workspace: 1, category: 1 });
knowledgeArticleSchema.index({ workspace: 1, createdMonth: 1 });
knowledgeArticleSchema.index({ title: 'text', content: 'text', tags: 'text' });

module.exports = mongoose.model('KnowledgeArticle', knowledgeArticleSchema);
