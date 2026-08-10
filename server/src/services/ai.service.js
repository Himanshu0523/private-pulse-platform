const Groq = require('groq-sdk');
const Message = require('../models/Message');
const MessageSummary = require('../models/MessageSummary');
const Conversation = require('../models/Conversation');

/**
 * Summarize a conversation using Groq AI and store the result.
 */
const summarizeConversation = async (conversationId) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      console.warn('GROQ_API_KEY missing. Cannot summarize.');
      return null;
    }
    const groq = new Groq({ apiKey });

    // Fetch the last 100 messages for this conversation
    const messages = await Message.find({ conversation: conversationId })
      .sort({ createdAt: -1 })
      .limit(100)
      .populate('sender', 'displayName username')
      .lean();

    if (messages.length === 0) return null;

    // Reverse to chronological order
    messages.reverse();

    const transcriptText = messages.map(m => {
      const name = m.sender?.displayName || m.sender?.username || 'Unknown';
      return `${name} [${new Date(m.createdAt).toLocaleString()}]: ${m.content}`;
    }).join('\n');

    const prompt = `
      You are an AI assistant tasked with summarizing a chat conversation.
      Read the following transcript and provide a concise, structured summary.
      Highlight key decisions, important topics discussed, and action items if any.
      
      Transcript:
      """
      ${transcriptText}
      """
      
      Provide the summary in plain text or simple markdown format (no JSON).
    `;

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.3,
    });

    const summaryText = completion.choices[0]?.message?.content?.trim() || '';

    if (!summaryText) return null;

    // Save or update the summary in DB
    const lastMessageAt = messages[messages.length - 1].createdAt;
    
    const summaryDoc = await MessageSummary.findOneAndUpdate(
      { conversationId },
      { 
        summaryText,
        messageCountAtSummary: messages.length, // simplify by just tracking the batch size for now
        lastMessageAt 
      },
      { new: true, upsert: true }
    );

    return summaryDoc;
  } catch (error) {
    console.error('AI Summarization Error:', error);
    throw error;
  }
};

/**
 * Perform a smart search over a user's recent messages across all conversations.
 * Uses AI to extract context based on natural language queries.
 */
const smartSearch = async (userId, query) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY missing');
    
    const groq = new Groq({ apiKey });

    // Find all conversations the user is part of
    const userConversations = await Conversation.find({ participants: userId }).select('_id').lean();
    const conversationIds = userConversations.map(c => c._id);

    // Fetch the latest 200 messages across these conversations
    // (A real implementation would use Atlas Vector Search here, but for this free tier iteration we pass recent context to the LLM)
    const messages = await Message.find({ conversation: { $in: conversationIds } })
      .sort({ createdAt: -1 })
      .limit(200)
      .populate('sender', 'displayName username')
      .populate('conversation', 'isGroup groupName')
      .lean();

    messages.reverse();

    const contextText = messages.map(m => {
      const name = m.sender?.displayName || m.sender?.username || 'Unknown';
      const convoName = m.conversation?.isGroup ? m.conversation.groupName : 'Direct Message';
      return `[${convoName}] ${name} (${new Date(m.createdAt).toLocaleString()}): ${m.content}`;
    }).join('\n');

    const prompt = `
      You are an intelligent search assistant. 
      The user is searching their recent chat history for the following query:
      QUERY: "${query}"
      
      Review the provided chat history context. Find relevant discussions, decisions, or mentions that match the user's intent.
      Extract and present the context clearly. If nothing matches, state that no relevant information was found in the recent history.
      
      Chat History Context:
      """
      ${contextText}
      """
    `;

    const completion = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
    });

    return completion.choices[0]?.message?.content?.trim() || 'No relevant information found.';
  } catch (error) {
    console.error('AI Smart Search Error:', error);
    throw error;
  }
};

module.exports = {
  summarizeConversation,
  smartSearch
};
