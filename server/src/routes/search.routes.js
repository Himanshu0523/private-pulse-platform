const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const { searchSemantic } = require('../services/vector-search.service');
const { searchAdvanced, getSearchAutocomplete } = require('../services/advanced-search.service');
const SearchQuery = require('../models/SearchQuery');
const { searchLimiter } = require('../middleware/rateLimiter');
const {
  validateSemanticSearch,
  validateAdvancedSearch,
  validateAutocomplete,
} = require('../validators/search.validator');

/**
 * GET /api/search/semantic
 * Vector semantic similarity search over messages
 */
router.get('/semantic', authMiddleware, searchLimiter, validateSemanticSearch, async (req, res) => {
  try {
    const { q, limit, conversationId, workspaceId } = req.query;

    const results = await searchSemantic(q, {
      limit: Number(limit) || 20,
      conversationId,
      workspaceId,
      userId: req.user._id,
    });

    return res.json({ success: true, query: q, results });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/search/advanced
 * Advanced message search supporting 7 filters
 */
router.get('/advanced', authMiddleware, searchLimiter, validateAdvancedSearch, async (req, res) => {
  try {
    const searchResult = await searchAdvanced(req.user._id, req.query);
    return res.json({ success: true, ...searchResult });
  } catch (err) {
    const status = err.statusCode || 500;
    return res.status(status).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/search/autocomplete
 * Search term autocompletion & suggestions
 */
router.get('/autocomplete', authMiddleware, searchLimiter, validateAutocomplete, async (req, res) => {
  try {
    const { q } = req.query;
    const suggestions = await getSearchAutocomplete(q, req.user._id);
    return res.json({ success: true, suggestions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/search/analytics (Admin view)
 */
router.get('/analytics', authMiddleware, async (req, res) => {
  try {
    const totalSearches = await SearchQuery.countDocuments();
    const zeroResults = await SearchQuery.countDocuments({ resultCount: 0 });

    const topQueries = await SearchQuery.aggregate([
      { $group: { _id: '$query', count: { $sum: 1 }, avgLatency: { $avg: '$executionTimeMs' } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]);

    return res.json({
      success: true,
      analytics: {
        totalSearches,
        zeroResultRate: totalSearches > 0 ? (zeroResults / totalSearches).toFixed(4) : 0,
        topQueries,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
