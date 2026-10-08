/**
  Legacy compatibility layer for smooth strangler migration.
  Provides compatibility fallbacks and bridges between old vertical structure and domain modules.
*/

module.exports = {
  models: {
    User: require('../models/User'),
    Message: require('../models/Message'),
    Conversation: require('../models/Conversation'),
    Workspace: require('../models/Workspace'),
    Call: require('../models/Call'),
    File: require('../models/File'),
    Friend: require('../models/Friend'),
    Notification: require('../models/Notification'),
    Poll: require('../models/Poll'),
    SearchQuery: require('../models/SearchQuery'),
  },
};
