const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const mongoose = require('mongoose');
const logAction = require('../utils/logAction');

// Get paginated messages for a conversation
exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const userId = req.user.id;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    // Check if user is part of the conversation
    if (!conversation.participants.includes(userId)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [messages, total] = await Promise.all([
      Message.find({ conversation: conversationId, isDeleted: false })
        .populate('sender', 'displayName email avatar')
        .populate('replyTo', 'content sender')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Message.countDocuments({ conversation: conversationId, isDeleted: false }),
    ]);

    // Mark messages as read (if the current user is the recipient)
    // We'll do this asynchronously
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: userId },
        status: { $ne: 'read' },
      },
      { status: 'read', readAt: new Date() }
    );

    await logAction(req.user.id, 'GET_MESSAGES', req, { conversationId }, true);

    return res.status(200).json({
      success: true,
      messages: messages.reverse(), // return ascending order
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get Messages Error:', error);
    await logAction(req.user.id, 'GET_MESSAGES', req, { conversationId }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Send message via HTTP (fallback or for testing)
exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, content, replyTo } = req.body;
    const userId = req.user.id;

    if (!conversationId || !content) {
      return res.status(400).json({ success: false, message: 'Conversation ID and content required.' });
    }

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ success: false, message: 'Conversation not found.' });

    if (!conversation.participants.includes(userId)) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    // Create message
    const message = await Message.create({
      conversation: conversationId,
      sender: userId,
      content,
      replyTo: replyTo || null,
    });

    // Populate sender
    await message.populate('sender', 'displayName email avatar');

    // Update conversation last message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      lastMessageAt: message.createdAt,
    });

    // Emit via socket (if req.io is attached)
    if (req.io) {
      const participants = conversation.participants.filter(p => p.toString() !== userId);
      // Emit to each participant's socket room (we'll use conversation room)
      req.io.to(conversationId).emit('receiveMessage', message);
      // Also send delivery status to sender (we'll handle via socket)
    }

    await logAction(req.user.id, 'SEND_MESSAGE', req, { conversationId, content }, true);

    return res.status(201).json({
      success: true,
      message,
    });
  } catch (error) {
    console.error('Send Message Error:', error);
    await logAction(req.user.id, 'SEND_MESSAGE', req, { conversationId, content }, false);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Edit message
exports.editMessage = async (req, res) => {
  try {
    const { messageId, content } = req.body;
    const userId = req.user.id;

    if (!messageId || !content) {
      return res.status(400).json({ success: false, message: 'Message ID and new content required.' });
    }

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ success: false, message: 'Message not found.' });

    if (message.sender.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized to edit this message.' });
    }

    if (message.isDeleted) {
      return res.status(400).json({ success: false, message: 'Cannot edit a deleted message.' });
    }

    // Store current content in edit history
    message.editHistory.push({ content: message.content, editedAt: new Date() });
    message.content = content;
    await message.save();

    // Emit to conversation room
    req.io.to(message.conversation.toString()).emit('messageEdited', {
      messageId: message._id,
      content,
      editedAt: new Date(),
    });

    return res.status(200).json({ success: true, message });
  } catch (error) {
    console.error('Edit Message Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Delete message (soft delete)
exports.deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params; // or from body
    const userId = req.user.id;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ success: false, message: 'Message not found.' });

    if (message.sender.toString() !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    message.isDeleted = true;
    await message.save();

    // Emit event
    req.io.to(message.conversation.toString()).emit('messageDeleted', {
      messageId: message._id,
    });

    return res.status(200).json({ success: true, message: 'Message deleted.' });
  } catch (error) {
    console.error('Delete Message Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};

// Add/remove reaction
exports.toggleReaction = async (req, res) => {
  try {
    const { messageId, emoji } = req.body;
    const userId = req.user.id;

    if (!messageId || !emoji) {
      return res.status(400).json({ success: false, message: 'Message ID and emoji required.' });
    }

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ success: false, message: 'Message not found.' });

    // Check if user already reacted with this emoji
    const existingReaction = message.reactions.find(
      r => r.user.toString() === userId && r.emoji === emoji
    );

    if (existingReaction) {
      // Remove reaction
      message.reactions = message.reactions.filter(r => r._id !== existingReaction._id);
    } else {
      // Add reaction
      message.reactions.push({ emoji, user: userId });
    }

    await message.save();

    // Emit update
    req.io.to(message.conversation.toString()).emit('reactionUpdated', {
      messageId: message._id,
      reactions: message.reactions,
    });

    return res.status(200).json({
      success: true,
      reactions: message.reactions,
    });
  } catch (error) {
    console.error('Toggle Reaction Error:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error.' });
  }
};