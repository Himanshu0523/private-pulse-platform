const aiService = require('../services/ai.service');

const Conversation = require('../models/Conversation');
const Message = require('../models/Message');

exports.summarizeChat = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user._id;
    
    // Strict Tenant Isolation: verify user is a participant
    const convo = await Conversation.findOne({ _id: conversationId, 'participants.user': userId });
    if (!convo) {
      return res.status(403).json({ message: 'Access denied: You are not a participant in this conversation.' });
    }

    const summary = await aiService.summarizeConversation(conversationId);
    
    if (!summary) {
      return res.status(404).json({ message: 'No messages found to summarize or AI service unavailable.' });
    }
    
    res.status(200).json(summary);
  } catch (error) {
    console.error('Summarize Chat Error:', error);
    res.status(500).json({ message: 'Error summarizing conversation.' });
  }
};

exports.smartSearch = async (req, res) => {
  try {
    const { query, conversationId, friendId, dateRange, limit } = req.body;
    if (!query) {
      return res.status(400).json({ message: 'Query is required.' });
    }

    if (conversationId) {
      const convo = await Conversation.findOne({ _id: conversationId, 'participants.user': req.user._id });
      if (!convo) {
        return res.status(403).json({ message: 'Access denied: You are not a participant in this conversation.' });
      }
    }

    const searchResult = await aiService.smartSearch(req.user._id, query, {
      conversationId,
      friendId,
      dateRange,
      limit
    });
    
    res.status(200).json({ result: searchResult });
  } catch (error) {
    console.error('Smart Search Error:', error);
    res.status(500).json({ message: 'Error performing smart search.' });
  }
};

exports.smartCompose = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: 'Message text is required.' });
    }

    const result = await aiService.smartCompose(message);
    res.status(200).json(result);
  } catch (error) {
    console.error('Smart Compose Error:', error);
    res.status(500).json({ message: 'Error analyzing message.' });
  }
};

const smartRepliesService = require('../services/smartReplies.service');

exports.getSmartReplies = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user._id;

    const message = await Message.findById(messageId);
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const convo = await Conversation.findOne({ _id: message.conversation, 'participants.user': userId });
    if (!convo) {
      return res.status(403).json({ success: false, message: 'Access denied: You are not a participant in this conversation.' });
    }

    const result = await smartRepliesService.generateSmartReplies(messageId, userId);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Smart Replies Error:', error);
    res.status(500).json({ success: false, message: 'Error generating smart replies.' });
  }
};
