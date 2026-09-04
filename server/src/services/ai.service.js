const Groq = require('groq-sdk');
const Message = require('../models/Message');
const MessageSummary = require('../models/MessageSummary');
const Conversation = require('../models/Conversation');
const Friend = require('../models/Friend');
const User = require('../models/User');

/**
 * Execute Groq completion with automatic model fallback for deprecated/unavailable models.
 */
const callGroqWithFallback = async (groq, params) => {
  const candidateModels = [
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'llama3-8b-8192',
    'mixtral-8x7b-32768',
    'gemma2-9b-it'
  ];

  let lastError;
  for (const model of candidateModels) {
    try {
      const response = await groq.chat.completions.create({
        ...params,
        model
      });
      return response;
    } catch (err) {
      if (err.status === 404 || err.code === 'model_not_found' || err.message?.includes('model')) {
        console.warn(`Groq model '${model}' unavailable (404). Trying next fallback...`);
        lastError = err;
        continue;
      }
      throw err;
    }
  }
  throw lastError;
};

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

    const contextText = messages.map(m => {
      const name = m.sender?.displayName || m.sender?.username || 'Unknown';
      return `${name}: ${m.text || '[Media/Attachment]'}`;
    }).join('\n');

    const prompt = `
      Summarize the following chat conversation context into key points, main discussions, and decisions made.
      Keep it structured, clear, and bulleted.
      
      Chat Context:
      """
      ${contextText}
      """
    `;

    const completion = await callGroqWithFallback(groq, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.2,
    });

    const summaryText = completion.choices[0]?.message?.content?.trim() || 'Summary unavailable.';

    // Save summary to database
    const summaryDoc = await MessageSummary.create({
      conversation: conversationId,
      summary: summaryText,
      messageCount: messages.length,
      createdAt: new Date(),
    });

    return summaryDoc;
  } catch (error) {
    console.error('AI Summarization Error:', error);
    return null;
  }
};

/**
 * Perform a smart search over a user's recent messages across all conversations.
 * Uses AI to extract context based on natural language queries.
 */
const smartSearch = async (userId, query, options = {}) => {
  try {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY missing');
    
    const groq = new Groq({ apiKey });
    let { conversationId, friendId, dateRange, limit = 300 } = options;

    // Fetch user's accepted contacts/friends
    const acceptedFriendships = await Friend.find({
      $or: [{ requester: userId }, { recipient: userId }],
      status: 'accepted'
    }).populate('requester recipient', 'displayName username avatarUrl').lean();

    const userFriends = acceptedFriendships
      .map(f => {
        if (!f.requester || !f.recipient) return null;
        const friendUser = f.requester._id?.toString() === userId.toString() ? f.recipient : f.requester;
        if (!friendUser || !friendUser._id) return null;
        return {
          id: friendUser._id.toString(),
          name: friendUser.displayName || friendUser.username || '',
          username: friendUser.username || ''
        };
      })
      .filter(Boolean);

    // Auto-detect friend name in query if friendId is not explicitly provided
    if (!friendId && !conversationId && query) {
      const lowerQuery = query.toLowerCase();
      const matchedFriend = userFriends.find(f => 
        (f.name && lowerQuery.includes(f.name.toLowerCase())) || 
        (f.username && lowerQuery.includes(f.username.toLowerCase()))
      );

      if (matchedFriend) {
        friendId = matchedFriend.id;
      }
    }

    let targetConversationIds = [];

    if (conversationId) {
      targetConversationIds = [conversationId];
    } else if (friendId) {
      const dmConvo = await Conversation.findOne({
        type: 'direct',
        'participants.user': { $all: [userId, friendId] }
      }).select('_id').lean();

      if (dmConvo) {
        targetConversationIds = [dmConvo._id];
      }
    }

    if (targetConversationIds.length === 0) {
      const userConversations = await Conversation.find({ 'participants.user': userId }).select('_id').lean();
      targetConversationIds = userConversations.map(c => c._id);
    }

    if (targetConversationIds.length === 0) {
      return {
        answer: "You are not currently part of any active conversations to search through.",
        matches: [],
        intent: "GENERAL_QUERY"
      };
    }

    // Date range filter
    const messageFilter = { conversation: { $in: targetConversationIds } };
    if (dateRange === 'today') {
      const startOfDay = new Date();
      startOfDay.setHours(0,0,0,0);
      messageFilter.createdAt = { $gte: startOfDay };
    } else if (dateRange === '7days') {
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      messageFilter.createdAt = { $gte: sevenDaysAgo };
    } else if (dateRange === '30days') {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      messageFilter.createdAt = { $gte: thirtyDaysAgo };
    }

    // Fetch messages based on filters — only text messages (skip encrypted/media for AI context)
    const messages = await Message.find({ ...messageFilter, type: 'text', text: { $exists: true, $ne: '' } })
      .sort({ createdAt: -1 })
      .limit(limit)
      .populate('sender', 'displayName username avatarUrl')
      .populate('conversation', 'type groupName')
      .lean();

    if (messages.length === 0) {
      return {
        answer: "No messages matched the specified conversation or time range filters.",
        matches: [],
        intent: "GENERAL_QUERY"
      };
    }

    const chronologicalMessages = [...messages].reverse();

    const contextList = chronologicalMessages.map(m => {
      const name = m.sender?.displayName || m.sender?.username || 'Unknown';
      const convoName = m.conversation?.type === 'group' ? (m.conversation.groupName || 'Group Chat') : 'Direct Message';
      return `[ID: ${m._id}] [Convo: ${convoName}] ${name} (${new Date(m.createdAt).toLocaleString()}): ${m.text}`;
    });

    const prompt = `
      You are an AI Smart Search Engine for Private Pulse Messaging Platform.
      Analyze the user's sentence query and search through the filtered chat history context below.

      USER QUERY: "${query}"
      ${conversationId ? `FILTER SCOPE: Specific Conversation` : `FILTER SCOPE: All User Chats`}
      ${dateRange && dateRange !== 'all' ? `TIME RANGE FILTER: ${dateRange}` : ''}

      CHAT HISTORY CONTEXT:
      """
      ${contextList.join('\n')}
      """

      INSTRUCTIONS:
      1. Interpret the user's intent (e.g. searching for a fact, asking for a decision summary, finding action items, or locating specific messages).
      2. Synthesize a direct, clear, professional answer addressing the user's sentence query.
      3. Identify the specific message IDs (from the [ID: ...] tags) that directly support your answer.

      OUTPUT FORMAT (Strict JSON string, no markdown wrappers):
      {
        "intent": "SEARCH_SUMMARY" | "ACTION_ITEMS" | "FACT_RETRIEVAL" | "GENERAL_QUERY",
        "answer": "Clear synthesized response here...",
        "relevantMessageIds": ["message_id_1", "message_id_2"]
      }
    `;

    const completion = await callGroqWithFallback(groq, {
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
    });

    const rawResponse = completion.choices[0]?.message?.content?.trim() || '';

    let parsedResult = {
      intent: 'GENERAL_QUERY',
      answer: rawResponse,
      matches: []
    };

    try {
      const cleanJson = rawResponse.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanJson);
      
      const matchedMsgs = messages.filter(m => 
        parsed.relevantMessageIds && parsed.relevantMessageIds.includes(m._id.toString())
      ).map(m => ({
        id: m._id,
        content: m.text,
        sender: m.sender?.displayName || m.sender?.username || 'Unknown',
        conversationName: m.conversation?.type === 'group' ? (m.conversation.groupName || 'Group Chat') : 'Direct Message',
        conversationId: m.conversation?._id,
        createdAt: m.createdAt
      }));

      parsedResult = {
        intent: parsed.intent || 'GENERAL_QUERY',
        answer: parsed.answer || 'Search completed.',
        matches: matchedMsgs
      };
    } catch (parseErr) {
      parsedResult = {
        intent: 'GENERAL_QUERY',
        answer: rawResponse || 'No relevant information found.',
        matches: []
      };
    }

    return parsedResult;
  } catch (error) {
    console.error('AI Smart Search Error:', error);
    if (error.message && error.message.includes('GROQ_API_KEY')) {
      return {
        intent: 'ERROR',
        answer: 'AI Smart Search service is currently offline (GROQ_API_KEY missing).',
        matches: []
      };
    }
    throw error;
  }
};

/**
 * Smart Compose: Analyze tone of a draft message and generate rewrites in different tones.
 */
const smartCompose = async (message) => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY missing');
  if (!message || !message.trim()) throw new Error('Message text is required');

  const groq = new Groq({ apiKey });

  const prompt = `
    You are an AI writing assistant for a professional messaging platform called Pulse.
    Analyze the following draft message and provide:
    1. A tone analysis of the original message (1-2 sentences max).
    2. Four improved rewrites: one Formal, one Casual, one Friendly, and one Concise version.
    
    Keep rewrites natural and preserve the core meaning. Each rewrite should be under 2 sentences.
    
    DRAFT MESSAGE: "${message}"
    
    OUTPUT FORMAT (strict JSON, no markdown wrappers):
    {
      "toneAnalysis": "Brief description of the original message tone...",
      "detectedTone": "Formal" | "Casual" | "Aggressive" | "Friendly" | "Neutral" | "Uncertain",
      "rewrites": {
        "formal": "Rewritten in a formal, professional tone...",
        "casual": "Rewritten in a casual, relaxed tone...",
        "friendly": "Rewritten in a warm, friendly tone...",
        "concise": "Rewritten as short and to the point as possible..."
      }
    }
  `;

  const completion = await callGroqWithFallback(groq, {
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.4,
  });

  const raw = completion.choices[0]?.message?.content?.trim() || '';
  const clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();

  try {
    return JSON.parse(clean);
  } catch {
    return {
      toneAnalysis: 'Could not analyze tone.',
      detectedTone: 'Neutral',
      rewrites: {
        formal: message,
        casual: message,
        friendly: message,
        concise: message
      }
    };
  }
};

module.exports = {
  summarizeConversation,
  smartSearch,
  smartCompose
};
