const express = require('express');
const router = express.Router();
const knowledgeController = require('../controllers/knowledge.controller');

router.get('/', knowledgeController.getArticles);
router.post('/index', knowledgeController.indexConversation);
router.get('/experts', knowledgeController.getExperts);
router.get('/deprecation-alerts', knowledgeController.getDeprecationAlerts);

router.put('/articles/:id/verify', knowledgeController.verifyArticle);
router.put('/articles/:id/deprecate', knowledgeController.deprecateArticle);
router.delete('/articles/:id', knowledgeController.deleteArticle);

router.get('/quota', knowledgeController.getQuota);
router.post('/tier', knowledgeController.updateTier);
router.post('/auto-refresh', knowledgeController.autoRefresh);

module.exports = router;
