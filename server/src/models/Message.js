const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: false,
    },
    senderType: {
      type: String,
      enum: ["USER", "AI_COPILOT", "SYSTEM", "INTEGRATION"],
      default: "USER",
    },
    aiCopilotMeta: {
      promptTokens: { type: Number, default: 0 },
      completionTokens: { type: Number, default: 0 },
      maskedPiiCount: { type: Number, default: 0 },
      modelUsed: { type: String, default: "" },
      requestId: { type: String, default: "" },
      isAiGenerated: { type: Boolean, default: false },
    },
    type: {
      type: String,
      enum: ["text", "image", "video", "file", "audio", "voice", "poll", "system"],
      default: "text",
    },
    poll: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Poll",
      default: null,
    },
    text: { type: String, default: "" },
    fileUrl: { type: String, default: null }, 
    fileMeta: {
      originalName: String,
      size: Number,
      mimeType: String,
      duration: Number, 
    },
    
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    // Threading Fields
    isThreadReply: {
      type: Boolean,
      default: false,
    },
    threadRoot: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    parentMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    replyCount: {
      type: Number,
      default: 0,
    },
    lastReplyAt: {
      type: Date,
      default: Date.now,
    },

    // Editing & Deletion Status
    editedAt: { type: Date, default: null },
    // Statuses
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
    // who has read this message (for group chats)
    readBy: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        readAt: { type: Date, default: Date.now },
      },
    ],
    // reactions (optional)
    reactions: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        emoji: String,
      },
    ],
    // mentions
    mentions: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    isPinned: { type: Boolean, default: false },
    deletedFor: [
      {
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        deletedAt: { type: Date, default: Date.now },
      },
    ],

    preview: {
  status: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'READY', 'FAILED'],
  },
  url: String,
  title: String,
  description: String,
  image: String,
  favicon: String,
  siteName: String,
  provider: String,
  metadata: mongoose.Schema.Types.Mixed,
  generatedAt: Date,
},

    // Encryption Fields 
    isEncrypted: { type: Boolean, default: false },
    ciphertext: { type: String },       // base64 encoded
    encryptedKey: { type: String },     // base64 encoded
    iv: { type: String },              // base64 encoded
    keyIv: { type: String },           // base64 encoded (IV for key wrapping)
    algorithm: { type: String, enum: ["AES-GCM"] },
    keyVersion: { type: Number },
    senderPublicKeyJwk: { type: Object }, // JWK for decryption

    // Integration Event Link — populated for senderType: 'INTEGRATION'
    integrationEvent: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'IntegrationEvent',
      default: null,
    },
    // Denormalized for fast rendering without a second round-trip
    integrationMeta: {
      provider: { type: String, default: null },
      eventType: { type: String, default: null },
      resource: { type: mongoose.Schema.Types.Mixed, default: null },
      idempotencyKey: { type: String, default: null },
      actor: {
        username: String,
        avatarUrl: String,
        profileUrl: String,
      },
      url: { type: String, default: null },
      status: { type: String, default: null },
      title: { type: String, default: null },
      description: { type: String, default: null },
      repository: {
        id: Number,
        name: String,
        fullName: String,
        url: String,
      },
      rawPayload: { type: String, default: null }, // truncated JSON for debugging
    },
    workspace: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workspace',
      default: null,
    },

    // Blind Search Index — HMAC-SHA-256 hashes of normalized message tokens.
    // Generated entirely client-side; the server never sees raw text.
    // Each element is a 64-char hex string (256-bit hash output).
    blindIndexes: {
      type: [String],
      default: [],
      index: false, // handled via compound index below
    },
  },
  { timestamps: true },
);

messageSchema.index({ conversation: 1, createdAt: -1});
// fetch all replies of a thread , ordered chronologically
messageSchema.index({ threadRoot: 1 , createdAt: 1});
// quickly find root messages (isThreadReply = false) with active thread, sorted by most recent reply.
messageSchema.index({ conversation: 1, isThreadReply: 1, lastReplyAt: -1});
// Multi-tenant blind search: fast O(log N) lookup by workspace + blind hash token
messageSchema.index({ workspace: 1, blindIndexes: 1 });
// Per-channel idempotency index: prevents duplicate event insertion race conditions across concurrent workers
messageSchema.index(
  { conversation: 1, 'integrationMeta.idempotencyKey': 1 },
  { unique: true, partialFilterExpression: { 'integrationMeta.idempotencyKey': { $type: 'string' } } }
);

module.exports = mongoose.model("Message", messageSchema);
