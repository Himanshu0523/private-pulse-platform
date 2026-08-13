const Conversation = require('../models/Conversation');
const mongoose = require('mongoose');

/**
 * Get all conversations for the logged-in user (both direct & group)
 */
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({
      'participants.user': userId,
    })
      .populate('participants.user', 'displayName email avatar status')
      .sort({ updatedAt: -1 })
      .lean();

    res.status(200).json(conversations);
  } catch (err) {
    console.error('Get Conversations Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

/**
 * Create or find an existing direct (1-to-1) conversation
 */
exports.createDirectConversation = async (req, res) => {
  try {
    const { userId } = req.body;
    const currentUserId = req.user._id;

    if (!userId) {
      return res.status(400).json({ message: 'Target User ID required' });
    }

    if (currentUserId.toString() === userId.toString()) {
      return res.status(400).json({ message: 'Cannot chat with yourself' });
    }

    // Check if a direct conversation already exists between these two users
    let conv = await Conversation.findOne({
      type: 'direct',
      'participants.user': { $all: [currentUserId, userId] },
      $expr: { $eq: [{ $size: '$participants' }, 2] },
    });

    if (!conv) {
      conv = await Conversation.create({
        type: 'direct',
        participants: [{ user: currentUserId }, { user: userId }],
      });
    }

    // Always return populated data so the frontend can render names/avatars
    conv = await Conversation.findById(conv._id)
      .populate('participants.user', 'displayName email avatar status');

    res.status(201).json(conv);
  } catch (err) {
    console.error('Create Direct Conversation Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

/**
 * Get a single conversation by ID (with authorization check)
 */
exports.getConversationById = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const conv = await Conversation.findOne({
      _id: conversationId,
      'participants.user': userId,
    }).populate('participants.user', 'displayName email avatar status');

    if (!conv) {
      return res.status(404).json({ message: 'Conversation not found' });
    }

    res.status(200).json(conv);
  } catch (err) {
    console.error('Get Conversation By ID Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

/**
 * Delete a conversation (only if user is a participant)
 */
exports.deleteConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const result = await Conversation.deleteOne({
      _id: conversationId,
      'participants.user': userId,
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Conversation not found or unauthorized' });
    }

    const Message = require('../models/Message');
    await Message.deleteMany({ conversation: conversationId });

    res.status(200).json({ success: true, message: 'Conversation deleted successfully.' });
  } catch (err) {
    console.error('Delete Conversation Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};