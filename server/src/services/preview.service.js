const crypto = require('crypto');
const { redis } = require('../utils/redis');
const { normalizeUrl } = require('../utils/urlNormalizer');
const { validateUrl } = require('../utils/urlValidator');
const { fetchProviderMetadata } = require('../providers');

const CACHE_PREFIX = 'preview:';
const CACHE_TTL = 60 * 60 * 24; // 24 hours

const generateCacheKey = (url) => CACHE_PREFIX + crypto.createHash('sha256').update(url).digest('hex');

const getCachedPreview = async (normalizedUrl) => {
  const key = generateCacheKey(normalizedUrl);
  const cached = await redis.get(key);
  return cached ? JSON.parse(cached) : null;
};

const setCachedPreview = async (normalizedUrl, previewData) => {
  const key = generateCacheKey(normalizedUrl);
  await redis.set(key, JSON.stringify(previewData), 'EX', CACHE_TTL);
};

const generatePreview = async (rawUrl) => {
  // Normalize
  const normalized = normalizeUrl(rawUrl);
  if (!normalized) throw new Error('Invalid URL after normalization');

  // Security check
  await validateUrl(normalized);

  // Check cache
  const cached = await getCachedPreview(normalized);
  if (cached) return cached;

  // Fetch via provider
  const metadata = await fetchProviderMetadata(normalized);

  const preview = {
    url: normalized,
    title: metadata.title,
    description: metadata.description,
    image: metadata.image,
    favicon: metadata.extraData?.favicon || '',
    siteName: metadata.extraData?.siteName || '',
    provider: metadata.extraData?.provider || 'generic',
    extraData: metadata.extraData || {},
    generatedAt: new Date(),
  };

  // Cache it
  await setCachedPreview(normalized, preview);
  return preview;
};

module.exports = { generatePreview };