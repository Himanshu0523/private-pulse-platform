const knowledgeController = require('./interfaces/knowledge.controller');
const knowledgeRoutes = require('./interfaces/knowledge.routes');
const KnowledgeArticle = require('../../models/KnowledgeArticle');

module.exports = {
  interfaces: {
    knowledgeController,
    knowledgeRoutes,
  },
  infrastructure: {
    knowledgeArticleModel: KnowledgeArticle,
  },
};
