/**
 * Vector Search Service
 * Manages Pinecone vector database integration and fallback in-memory semantic search.
 */
const { generateEmbedding, cosineSimilarity } = require('./embedding.service');
const Message = require('../models/Message');

// In-memory vector cache for local fallback when Pinecone credentials are not supplied
const localVectorStore = new Map();

/**
 * Index a message vector.
 */
async function indexMessageVector(messageId, text, metadata = {}) {
  if (!text) return;

  try {
    const embedding = await generateEmbedding(text);

    if (process.env.PINECONE_API_KEY && process.env.PINECONE_ENVIRONMENT) {
      // Send to Pinecone REST API
      const indexHost = process.env.PINECONE_INDEX_HOST;
      if (indexHost) {
        await fetch(`https://${indexHost}/vectors/upsert`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Api-Key': process.env.PINECONE_API_KEY
          },
          body: JSON.stringify({
            vectors: [{
              id: messageId.toString(),
              values: embedding,
              metadata: {
                ...metadata,
                text: text.slice(0, 500)
              }
            }]
          })
        });
        return;
      }
    }

    // Local fallback indexing
    localVectorStore.set(messageId.toString(), {
      embedding,
      metadata: { ...metadata, text }
    });
  } catch (err) {
    console.error(`[VectorSearch] Failed to index message ${messageId}:`, err.message);
  }
}

/**
 * Perform semantic search for a text query across indexed messages.
 */
async function searchSemantic(queryText, options = {}) {
  const { limit = 20, conversationId, workspaceId } = options;
  const queryVector = await generateEmbedding(queryText);

  if (process.env.PINECONE_API_KEY && process.env.PINECONE_INDEX_HOST) {
    try {
      const response = await fetch(`https://${process.env.PINECONE_INDEX_HOST}/query`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Api-Key': process.env.PINECONE_API_KEY
        },
        body: JSON.stringify({
          vector: queryVector,
          topK: limit,
          includeMetadata: true
        })
      });

      if (response.ok) {
        const data = await response.json();
        return data.matches.map(m => ({
          messageId: m.id,
          score: m.score,
          metadata: m.metadata
        }));
      }
    } catch (err) {
      console.warn('[VectorSearch] Pinecone query failed, falling back to database similarity search:', err.message);
    }
  }

  // Fallback: Database text + local vector scoring
  const Conversation = require('../models/Conversation');
  const WorkspaceMember = require('../models/WorkspaceMember');

  const filter = {};
  if (workspaceId) {
    if (options.userId) {
      const isMember = await WorkspaceMember.findOne({ workspace: workspaceId, user: options.userId });
      if (!isMember) {
        const err = new Error('Access denied: You are not a member of this workspace');
        err.statusCode = 403;
        throw err;
      }
    }
    filter.workspaceId = workspaceId;
  }

  if (conversationId) {
    if (options.userId) {
      const isParticipant = await Conversation.findOne({ _id: conversationId, 'participants.user': options.userId });
      if (!isParticipant) {
        const err = new Error('Access denied: You are not a participant in this conversation');
        err.statusCode = 403;
        throw err;
      }
    }
    filter.conversation = conversationId;
  } else if (!workspaceId && options.userId) {
    const userConvos = await Conversation.find({ 'participants.user': options.userId }).distinct('_id');
    filter.conversation = { $in: userConvos };
  }

  const messages = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate('sender', 'displayName username avatar')
    .lean();

  const scoredResults = await Promise.all(messages.map(async (msg) => {
    const msgVector = localVectorStore.get(msg._id.toString())?.embedding 
      || await generateEmbedding(msg.text || '');
    const score = cosineSimilarity(queryVector, msgVector);
    return {
      message: msg,
      score: parseFloat(score.toFixed(4))
    };
  }));

  scoredResults.sort((a, b) => b.score - a.score);
  return scoredResults.slice(0, limit);
}

module.exports = {
  indexMessageVector,
  searchSemantic
};
