const knowledgeService = require('../services/knowledge.service');
const KnowledgeArticle = require('../models/KnowledgeArticle');
const WorkspaceMember = require('../models/WorkspaceMember');

/**
 * Helper to assert workspace membership
 */
async function checkWorkspaceAccess(workspaceId, userId, requiredRoles = null) {
  if (!workspaceId) return null;
  const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: userId });
  if (!membership) {
    const err = new Error('Access denied: You are not a member of this workspace');
    err.statusCode = 403;
    throw err;
  }
  if (requiredRoles && !requiredRoles.includes(membership.role)) {
    const err = new Error(`Access denied: Requires one of roles: [${requiredRoles.join(', ')}]`);
    err.statusCode = 403;
    throw err;
  }
  return membership;
}

/**
 * Get indexed articles for workspace
 */
const getArticles = async (req, res, next) => {
  try {
    const { workspaceId, query, category, isDeprecated } = req.query;
    const userId = req.user._id;

    if (workspaceId) {
      await checkWorkspaceAccess(workspaceId, userId);
    }

    const articles = await knowledgeService.searchArticles(workspaceId, {
      query,
      category,
      isDeprecated: isDeprecated === 'true' ? true : isDeprecated === 'false' ? false : undefined,
    });
    res.json({ success: true, articles });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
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

    if (workspaceId) {
      await checkWorkspaceAccess(workspaceId, userId, ['owner', 'admin', 'moderator', 'member']);
    }

    const result = await knowledgeService.autoIndexConversation(conversationId, workspaceId, userId);
    res.json({
      success: true,
      message: `Successfully extracted ${result.articles.length} knowledge articles from conversation!`,
      ...result,
    });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    res.status(400).json({ success: false, message: error.message });
  }
};

/**
 * "Who knows about X?" Expert Finder
 */
const getExperts = async (req, res, next) => {
  try {
    const { workspaceId, query } = req.query;
    if (workspaceId) {
      await checkWorkspaceAccess(workspaceId, req.user._id);
    }
    if (!query) {
      return res.json({ success: true, experts: [] });
    }
    const experts = await knowledgeService.findExperts(workspaceId, query);
    res.json({ success: true, experts });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    next(error);
  }
};

/**
 * Get Auto-Deprecation Alerts
 */
const getDeprecationAlerts = async (req, res, next) => {
  try {
    const { workspaceId } = req.query;
    if (workspaceId) {
      await checkWorkspaceAccess(workspaceId, req.user._id);
    }
    const alerts = await knowledgeService.checkDeprecationAlerts(workspaceId);
    res.json({ success: true, alerts });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    next(error);
  }
};

/**
 * Verify Article as Up-To-Date
 */
const verifyArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const article = await KnowledgeArticle.findById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    if (article.workspace) {
      await checkWorkspaceAccess(article.workspace, req.user._id, ['owner', 'admin', 'moderator']);
    }
    const updated = await knowledgeService.verifyArticle(id);
    res.json({ success: true, article: updated, message: 'Article verified as up-to-date!' });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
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
    const article = await KnowledgeArticle.findById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    if (article.workspace) {
      await checkWorkspaceAccess(article.workspace, req.user._id, ['owner', 'admin', 'moderator']);
    }
    const updated = await knowledgeService.deprecateArticle(id, reason);
    res.json({ success: true, article: updated, message: 'Article marked as deprecated.' });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
    next(error);
  }
};

/**
 * Delete Article
 */
const deleteArticle = async (req, res, next) => {
  try {
    const { id } = req.params;
    const article = await KnowledgeArticle.findById(id);
    if (!article) {
      return res.status(404).json({ success: false, message: 'Article not found' });
    }
    if (article.workspace) {
      await checkWorkspaceAccess(article.workspace, req.user._id, ['owner', 'admin', 'moderator']);
    }
    await KnowledgeArticle.findByIdAndDelete(id);
    res.json({ success: true, message: 'Article deleted successfully.' });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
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
    if (workspaceId) {
      await checkWorkspaceAccess(workspaceId, userId);
    }
    const quota = await knowledgeService.getQuota(workspaceId, userId);
    res.json({ success: true, quota });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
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

    if (workspaceId) {
      await checkWorkspaceAccess(workspaceId, userId, ['owner', 'admin']);
    }

    const quota = await knowledgeService.updateTier(workspaceId, userId, tier);
    res.json({
      success: true,
      quota,
      message: `Workspace tier updated to ${tier.toUpperCase()}!`,
    });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ success: false, message: error.message });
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
