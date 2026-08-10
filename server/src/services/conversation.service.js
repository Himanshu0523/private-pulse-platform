const Conversation = require("../models/Conversation");
const mongoose = require("mongoose");

/**
 * Create or return an existing private conversation
 */
exports.createPrivateConversation = async (currentUserId, targetUserId) => {
  const cId = new mongoose.Types.ObjectId(currentUserId);
  const tId = new mongoose.Types.ObjectId(targetUserId);

  if (cId.equals(tId)) {
    throw new Error("You cannot start a conversation with yourself.");
  }

  // Find conversation where type is 'direct' and both users are in participants.user
  let conversation = await Conversation.findOne({
    type: 'direct',
    'participants.user': { $all: [cId, tId] },
    $expr: { $eq: [{ $size: "$participants" }, 2] }
  }).populate("participants.user", "displayName email avatar status");

  if (conversation) {
    return conversation;
  }

  // Create new conversation following the correct schema
  conversation = await Conversation.create({
    type: 'direct',
    participants: [{ user: cId }, { user: tId }],
  });

  return await Conversation.findById(conversation._id)
    .populate("participants.user", "displayName email avatar status");
};

/**
 * Get all conversations for a user
 */
exports.getUserConversations = async (userId) => {
  return await Conversation.find({ 'participants.user': userId })
    .populate("participants.user", "displayName email avatar status")
    .sort({ updatedAt: -1 });
};

/**
 * Get conversation by ID
 */
exports.getConversationById = async (conversationId, userId) => {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    'participants.user': userId,
  })
    .populate("participants.user", "displayName email avatar status");

  if (!conversation) {
    throw new Error("Conversation not found.");
  }

  return conversation;
};

/**
 * Delete conversation
 */
exports.deleteConversation = async (conversationId, userId) => {
  const result = await Conversation.deleteOne({
    _id: conversationId,
    'participants.user': userId,
  });

  if (result.deletedCount === 0) {
    throw new Error("Conversation not found or unauthorized.");
  }

  return { success: true, message: "Conversation deleted successfully." };
};