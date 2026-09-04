const mongoose = require('mongoose');

const pollOptionSchema = new mongoose.Schema({
  text: { type: String, required: true, trim: true, maxlength: 200 },
  votes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
});

const pollSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    question: { type: String, required: true, trim: true, maxlength: 500 },
    options: { type: [pollOptionSchema], validate: [(v) => v.length >= 2 && v.length <= 10, 'Polls require 2–10 options'] },
    allowMultiple: { type: Boolean, default: false },
    isAnonymous: { type: Boolean, default: false },
    endsAt: { type: Date, default: null }, // null = no expiry
    isClosed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Virtual: total votes across all options
pollSchema.virtual('totalVotes').get(function () {
  return this.options.reduce((sum, o) => sum + o.votes.length, 0);
});

pollSchema.set('toJSON', { virtuals: true });
pollSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Poll', pollSchema);
