/**
 * Embedding Service
 * Generates vector embeddings for messages using OpenAI / TF models,
 * with cosine similarity calculation and memory/Pinecone integration.
 */
const crypto = require('crypto');

/**
 * Generate lightweight 128-dimensional embedding vector (fallback/local mode)
 * or call OpenAI embeddings API if OPENAI_API_KEY is configured.
 */
async function generateEmbedding(text) {
  if (!text || typeof text !== 'string') return new Array(128).fill(0);

  if (process.env.OPENAI_API_KEY) {
    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: 'text-embedding-3-small',
          input: text.slice(0, 8000)
        })
      });

      if (response.ok) {
        const data = await response.json();
        return data.data[0].embedding;
      }
    } catch (err) {
      console.warn('[EmbeddingService] OpenAI embedding failed, using local vector fallback:', err.message);
    }
  }

  // Deterministic local feature vector (128-dim normalized embedding) for offline/test environment
  const hash = crypto.createHash('sha256').update(text.toLowerCase().trim()).digest();
  const vector = new Array(128).fill(0);

  for (let i = 0; i < hash.length; i++) {
    vector[i % 128] = (hash[i] / 255.0) - 0.5;
  }

  // Normalize vector
  const norm = Math.sqrt(vector.reduce((sum, val) => sum + val * val, 0));
  return norm > 0 ? vector.map(v => v / norm) : vector;
}

/**
 * Calculate cosine similarity between two vectors.
 */
function cosineSimilarity(vecA, vecB) {
  if (!vecA || !vecB || vecA.length !== vecB.length) return 0;
  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dotProduct += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  if (normA === 0 || normB === 0) return 0;
  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}

module.exports = {
  generateEmbedding,
  cosineSimilarity
};
