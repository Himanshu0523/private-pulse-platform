const aiController = require('./interfaces/ai.controller');
const aiRoutes = require('./interfaces/ai.routes');
const aiService = require('../../services/ai.service');

module.exports = {
  interfaces: {
    aiController,
    aiRoutes,
  },
  application: {
    aiService,
  },
};
