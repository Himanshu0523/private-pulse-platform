const knowledgeService = require('../services/knowledge.service');
const KnowledgeArticle = require('../models/KnowledgeArticle');

/**
 * Get indexed articles for workspace
 */
const getArticles = async (req, res, next) => {
  try {
    const { workspaceId, query, category, isDeprecated } = req.query;
    const articles = await knowledgeService.searchArticles(workspaceId, {
      query,
      category,
      isDeprecated: isDeprecated === 'true' ? true : isDeprecated === 'false' ? false : undefined,
    });
    res.json({ success: true, articles });
  } catch (error) {
    next(error);
  }
};

/**
 * Index a conversation into knowledge base articles
 */
const indexConversation = async (req, res, next) => {
  try {
    const { conversationId, workspaceId } = req.body;
    const userId = req.user._id;

    if (!conversationId) {
      return res.status(400).json({ success: false, message: 'conversationId is required' });
    }

    const result = await knowledgeService.autoIndexConversation(conversationId, workspaceId, userId);
    res.json({
      success: true,
      message: `Successfully extracted ${result.articles.length} knowledge articles from conversation!`,
      ...result,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * "Who knows about X?" Expert Finder
 */
const getExperts = async (req, res, next) => {
  try {
    const { workspaceId, query } = req.query;
    if (!query) {
      return res.json({ success: true, experts: [] });
    }
    const experts = await knowledgeService.findExperts(workspaceId, query);
    res.json({ success: true, experts });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Auto-Deprecation Alerts
 */
const getDeprecationAlerts = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;
    const alerts = await knowledgeService.checkDeprecationAlerts(workspaceId);
    res.json({ success: true, alerts });
  } catch (error) {
    next(error);
  }
};

/**
 * Verify Article as Up-To-Date
 */
const verifyArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const article = await knowledgeService.verifyArticle(id);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    res.json({ success: true, article, message: 'Article verified as up-to-date!' });
  } catch (error) {
    next(error);
  }
};

/**
 * Mark Article as Deprecated
 */
const deprecateArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const article = await knowledgeService.deprecateArticle(id, reason);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    res.json({ success: true, article, message: 'Article marked as deprecated.' });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete Article
 */
const deleteArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    await KnowledgeArticle.findByIdAndDelete(id);
    res.json({ success: true, message: 'Article deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

/**
 * Get Storage Quota & Tier Info
 */
const getQuota = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;
    const userId = req.user._id;
    const quota = await knowledgeService.getQuota(workspaceId, userId);
    res.json({ success: true, quota });
  } catch (error) {
    next(error);
  }
};

/**
 * Toggle Free / Paid Tier Status
 */
const updateTier = async (req, res, next) => {
  try {
    const { workspaceId, tier } = req.body;
    const userId = req.user._id;

    if (!['free', 'paid'].includes(tier)) {
      return res.status(400).json({ success: false, message: 'Tier must be "free" or "paid"' });
    }

    const quota = await knowledgeService.updateTier(workspaceId, userId, tier);
    res.json({
      success: true,
      quota,
      message: `Workspace tier updated to ${tier.toUpperCase()}!`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Auto-refresh Paid Tier Background Indexing
 */
const autoRefresh = async (req, res, next) => {
  try {
    const { workspaceId } = req.body;
    const userId = req.user._id;
    const result = await knowledgeService.autoRefreshPaidTier(workspaceId, userId);
    res.json({ success: true, ...result });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  getArticles,
  indexConversation,
  getExperts,
  getDeprecationAlerts,
  verifyArticle,
  deprecateArticle,
  deleteArticle,
  getQuota,
  updateTier,
  autoRefresh,
};
