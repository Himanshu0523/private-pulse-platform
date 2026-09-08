/**
 * Smart Replies Service
 * Context-aware AI reply suggestion engine powered by Groq AI (Llama-3 models).
 */
const Groq = require('groq-sdk');
const Message = require('../models/Message');

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  return new Groq({ apiKey });
};

/**
 * Generate 3 context-aware quick smart replies for a target message.
 */
async function generateSmartReplies(messageId, userId) {
  const message = await Message.findById(messageId)
    .populate('sender', 'displayName username')
    .lean();

  if (!message || !message.text) {
    return { suggestions: ['Sounds good!', 'Got it, thanks.', 'I will check and get back to you.'] };
  }

  const groq = getGroqClient();
  if (!groq) {
    // Fallback default quick replies if GROQ_API_KEY is not set
    return {
      suggestions: [
        'Sounds good!',
        'Got it, thanks!',
        'Let me take a look at this.'
      ]
    };
  }

  // Fetch previous 5 context messages
  const recentMessages = await Message.find({
    conversation: message.conversation,
    createdAt: { $lte: message.createdAt }
  })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('sender', 'displayName username')
    .lean();

  recentMessages.reverse();

  const conversationContext = recentMessages.map(m => {
    const name = m.sender?.displayName || m.sender?.username || 'User';
    return `${name}: ${m.text}`;
  }).join('\n');

  const prompt = `
You are an AI assistant generating short, natural, human-like quick chat replies.
Based on the following recent chat history, generate EXACTLY 3 distinct, concise quick-reply options for the user to choose from.
Return JSON format ONLY: {"suggestions": ["Option 1", "Option 2", "Option 3"]}

Recent Chat History:
"""
${conversationContext}
"""
`;

  try {
    const response = await groq.chat.completions.create({
      model: 'llama-3.1-8b-instant',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 150,
      response_format: { type: 'json_object' }
    });

    const content = response.choices[0]?.message?.content;
    const parsed = JSON.parse(content);
    if (parsed.suggestions && Array.isArray(parsed.suggestions) && parsed.suggestions.length > 0) {
      return { suggestions: parsed.suggestions.slice(0, 3) };
    }
  } catch (err) {
    console.error('[SmartReplies] Groq call failed:', err.message);
  }

  return {
    suggestions: [
      'Sounds good!',
      'Thanks for updating me.',
      'I will look into this right away.'
    ]
  };
}

module.exports = {
  generateSmartReplies
};
