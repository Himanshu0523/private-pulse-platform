const conversationController = require('./interfaces/conversation.controller');
const conversationRoutes = require('./interfaces/conversation.routes');
const Conversation = require('../../models/Conversation');

module.exports = {
  interfaces: {
    conversationController,
    conversationRoutes,
  },
  infrastructure: {
    conversationModel: Conversation,
  },
};
