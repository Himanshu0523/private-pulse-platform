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

/**
 * Update conversation settings (Disappearing messages timer, isEncrypted toggle, Favorite status, Custom List)
 */
exports.updateConversationSettings = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;
    const { disappearingMessagesDuration, isEncrypted, isFavorite, listName } = req.body;

    const conv = await Conversation.findOne({
      _id: conversationId,
      'participants.user': userId,
    });

    if (!conv) {
      return res.status(404).json({ message: 'Conversation not found or unauthorized' });
    }

    if (disappearingMessagesDuration !== undefined) {
      conv.disappearingMessagesDuration = Number(disappearingMessagesDuration);
    }
    if (isEncrypted !== undefined) {
      conv.isEncrypted = Boolean(isEncrypted);
    }

    if (isFavorite !== undefined) {
      const favIndex = conv.favoritedBy.indexOf(userId);
      if (isFavorite && favIndex === -1) {
        conv.favoritedBy.push(userId);
      } else if (!isFavorite && favIndex !== -1) {
        conv.favoritedBy.splice(favIndex, 1);
      }
    }

    if (listName !== undefined) {
      const existingListIdx = conv.userLists.findIndex((ul) => ul.user.toString() === userId.toString());
      if (listName.trim() === '') {
        if (existingListIdx !== -1) conv.userLists.splice(existingListIdx, 1);
      } else {
        if (existingListIdx !== -1) {
          conv.userLists[existingListIdx].listName = listName.trim();
        } else {
          conv.userLists.push({ user: userId, listName: listName.trim() });
        }
      }
    }

    await conv.save();
    const updatedConv = await Conversation.findById(conv._id).populate('participants.user', 'displayName email avatar status');
    res.status(200).json(updatedConv);
  } catch (err) {
    console.error('Update Conversation Settings Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

/**
 * Clear chat history without deleting the conversation container
 */
exports.clearChatHistory = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;

    const conv = await Conversation.findOne({
      _id: conversationId,
      'participants.user': userId,
    });

    if (!conv) {
      return res.status(404).json({ message: 'Conversation not found or unauthorized' });
    }

    const Message = require('../models/Message');
    await Message.deleteMany({ conversation: conversationId });

    conv.lastMessage = undefined;
    await conv.save();

    res.status(200).json({ success: true, message: 'Chat history cleared successfully.' });
  } catch (err) {
    console.error('Clear Chat History Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};

/**
 * Export conversation messages formatted as a file download (JSON or Text format)
 */
exports.exportChat = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { format = 'json' } = req.query;
    const userId = req.user._id;

    const conv = await Conversation.findOne({
      _id: conversationId,
      'participants.user': userId,
    }).populate('participants.user', 'displayName email');

    if (!conv) {
      return res.status(404).json({ message: 'Conversation not found or unauthorized' });
    }

    const Message = require('../models/Message');
    const messages = await Message.find({
      conversation: conversationId,
      deletedFor: { $not: { $elemMatch: { user: userId } } },
    })
      .sort({ createdAt: 1 })
      .populate('sender', 'displayName email')
      .lean();

    const title = conv.title || 'Chat Export';
    const filename = `chat_export_${conversationId}_${Date.now()}.${format === 'txt' ? 'txt' : 'json'}`;

    if (format === 'txt') {
      let txtContent = `=========================================\n`;
      txtContent += `Chat Export: ${title}\n`;
      txtContent += `Exported At: ${new Date().toLocaleString()}\n`;
      txtContent += `Total Messages: ${messages.length}\n`;
      txtContent += `=========================================\n\n`;

      messages.forEach((msg) => {
        const senderName = msg.sender?.displayName || msg.sender?.email || 'Unknown';
        const timestamp = new Date(msg.createdAt).toLocaleString();
        let content = msg.text || '';
        if (msg.isEncrypted) {
          content = '[Encrypted Message]';
        } else if (msg.fileUrl) {
          content = `[File: ${msg.fileMeta?.originalName || msg.fileUrl}] ${content}`;
        }
        txtContent += `[${timestamp}] ${senderName}: ${content}\n`;
      });

      res.setHeader('Content-Type', 'text/plain');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).send(txtContent);
    } else {
      const exportData = {
        conversationId,
        exportedAt: new Date().toISOString(),
        totalMessages: messages.length,
        participants: conv.participants.map(p => ({
          id: p.user._id,
          name: p.user.displayName,
          email: p.user.email
        })),
        messages: messages.map(m => ({
          id: m._id,
          sender: m.sender ? { id: m.sender._id, name: m.sender.displayName } : null,
          text: m.isEncrypted ? '[Encrypted Message]' : m.text,
          type: m.type,
          fileUrl: m.fileUrl,
          fileMeta: m.fileMeta,
          isEncrypted: m.isEncrypted,
          createdAt: m.createdAt
        }))
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).json(exportData);
    }
  } catch (err) {
    console.error('Export Chat Error:', err);
    res.status(500).json({ message: 'Internal Server Error' });
  }
};