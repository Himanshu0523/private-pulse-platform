const aiService = require('../services/ai.service');

exports.summarizeChat = async (req, res) => {
  try {
    const { conversationId } = req.params;
    
    // In a real app, verify the user is a participant in this conversation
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
    const result = await smartRepliesService.generateSmartReplies(messageId, req.user._id);
    res.status(200).json({ success: true, ...result });
  } catch (error) {
    console.error('Smart Replies Error:', error);
    res.status(500).json({ success: false, message: 'Error generating smart replies.' });
  }
};
