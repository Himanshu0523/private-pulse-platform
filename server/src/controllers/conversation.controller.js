const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const mongoose = require('mongoose');


// Helper to get or create a one-to-one conversation
exports.getOrCreateConversation = async (req, res) => {
  try {
    const { userId } = req.body; // the other user's ID
    const currentUserId = req.user.id;

    if (!userId) return res.status(400).json({ success: false, message: 'User ID required.' });
    if (userId === currentUserId) return res.status(400).json({ success: false, message: 'Cannot chat with yourself.' });

    // Check if other user exists
    const otherUser = await User.findById(userId);
    if (!otherUser) return res.status(404).json({ success: false, message: 'User not found.' });

    // Find existing conversation (one-to-one)
    let conversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [currentUserId, userId], $size: 2 },
    }).populate('participants', 'displayName email avatar status lastSeen');

    if (!conversation) {
      // Create new conversation
      conversation = await Conversation.create({
        participants: [currentUserId, userId],
      });
      // Populate after creation
      conversation = await Conversation.findById(conversation._id)
        .populate('participants', 'displayName email avatar status lastSeen');
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error('Get/Create Conversation Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Get all conversations for the current user
exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.id;

    const conversations = await Conversation.find({
      participants: userId,
    })
      .populate('participants', 'displayName email avatar status lastSeen')
      .populate({
        path: 'lastMessage',
        populate: { path: 'sender', select: 'displayName' },
      })
      .sort({ lastMessageAt: -1 })
      .lean();

    // For each conversation, compute unread count (messages where status != 'read' and sender != userId)
    // This can be optimized with aggregation, but we'll do a loop for simplicity.
    const conversationsWithUnread = await Promise.all(
      conversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          sender: { $ne: userId },
          status: { $ne: 'read' },
          isDeleted: false,
        });
        return { ...conv, unreadCount };
      })
    );

    return res.status(200).json({
      success: true,
      conversations: conversationsWithUnread,
    });
  } catch (error) {
    console.error('Get Conversations Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};