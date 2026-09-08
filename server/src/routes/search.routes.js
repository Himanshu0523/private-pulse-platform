const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const { searchSemantic } = require('../services/vector-search.service');
const { searchAdvanced, getSearchAutocomplete } = require('../services/advanced-search.service');
const SearchQuery = require('../models/SearchQuery');

/**
 * GET /api/search/semantic
 * Vector semantic similarity search over messages
 */
router.get('/semantic', authMiddleware, async (req, res) => {
  try {
    const { q, limit, conversationId, workspaceId } = req.query;
    if (!q) {
      return res.status(400).json({ success: false, message: 'Query parameter q is required' });
    }

    const results = await searchSemantic(q, {
      limit: Number(limit) || 20,
      conversationId,
      workspaceId
    });

    return res.json({ success: true, query: q, results });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/search/advanced
 * Advanced message search supporting 7 filters
 */
router.get('/advanced', authMiddleware, async (req, res) => {
  try {
    const searchResult = await searchAdvanced(req.user._id, req.query);
    return res.json({ success: true, ...searchResult });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/search/autocomplete
 * Search term autocompletion & suggestions
 */
router.get('/autocomplete', authMiddleware, async (req, res) => {
  try {
    const { q } = req.query;
    const suggestions = await getSearchAutocomplete(q, req.user._id);
    return res.json({ success: true, suggestions });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/search/analytics (Admin view - Week 11)
 * Search analytics metrics: top search queries, zero result counts, response times
 */
router.get('/analytics', authMiddleware, async (req, res) => {
  try {
    const totalSearches = await SearchQuery.countDocuments();
    const zeroResultsCount = await SearchQuery.countDocuments({ resultsCount: 0 });
    
    const topQueries = await SearchQuery.aggregate([
      { $group: { _id: '$queryText', count: { $sum: 1 }, avgResults: { $avg: '$resultsCount' } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const zeroResultQueries = await SearchQuery.aggregate([
      { $match: { resultsCount: 0 } },
      { $group: { _id: '$queryText', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    return res.json({
      success: true,
      analytics: {
        totalSearches,
        zeroResultsCount,
        zeroResultRate: totalSearches > 0 ? ((zeroResultsCount / totalSearches) * 100).toFixed(2) + '%' : '0%',
        topQueries,
        zeroResultQueries
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
