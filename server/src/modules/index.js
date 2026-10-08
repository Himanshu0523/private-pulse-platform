/**
 * Feature Modules Registry — Domain-Driven Modular Export
 * Groups backend controllers, routes, models, and services by domain feature.
 */

// Auth Domain Module
exports.authModule = {
  routes: require('../routes/auth.routes'),
  userRoutes: require('../routes/user.routes'),
  controller: require('../controllers/auth.controller'),
  userController: require('../controllers/user.controller'),
  model: require('../models/User'),
};

// Chat & Messaging Domain Module
exports.chatModule = {
  messageRoutes: require('../routes/message.routes'),
  conversationRoutes: require('../routes/conversation.routes'),
  threadRoutes: require('../routes/thread.routes'),
  scheduledMessageRoutes: require('../routes/scheduledMessage.routes'),
  pollRoutes: require('../routes/poll.routes'),
  groupRoutes: require('../routes/group.routes'),
  messageController: require('../controllers/message.controller'),
  conversationController: require('../controllers/conversation.controller'),
  messageModel: require('../models/Message'),
  conversationModel: require('../models/Conversation'),
  pollModel: require('../models/Poll'),
};

// Modular Messaging Domain Layer (Strangler Migration)
exports.messagingDomain = require('./messaging');


// Calls & Audio/Video Calling Domain Module
exports.callsModule = {
  callRoutes: require('../routes/call.routes'),
  roomRoutes: require('../routes/room.routes'),
  webrtcRoutes: require('../routes/webrtc.routes'),
  callController: require('../controllers/call.controller'),
  roomController: require('../controllers/room.controller'),
  callModel: require('../models/Call'),
  roomModel: require('../models/Room'),
};

// Storage & File Management Domain Module
exports.filesModule = {
  routes: require('../routes/file.routes'),
  controller: require('../controllers/file.controller'),
  model: require('../models/File'),
  r2Service: require('../services/r2.service'),
};

// AI & Intelligence Domain Module
exports.aiModule = {
  routes: require('../routes/ai.routes'),
  controller: require('../controllers/ai.controller'),
  service: require('../services/ai.service'),
  previewService: require('../services/preview.service'),
};

// Friends & Social Connections Domain Module
exports.friendsModule = {
  routes: require('../routes/friend.routes'),
  controller: require('../controllers/friend.controller'),
  model: require('../models/Friend'),
};

// Workspaces & Organizations Domain Module
exports.workspaceModule = {
  routes: require('../routes/workspace.routes'),
  service: require('../services/workspace.service'),
  model: require('../models/Workspace'),
};

// Knowledge Base Domain Module
exports.knowledgeModule = {
  routes: require('../routes/knowledge.routes'),
  controller: require('../controllers/knowledge.controller'),
  service: require('../services/knowledge.service'),
  model: require('../models/KnowledgeArticle'),
};

// Webhooks Domain Module
exports.webhooksModule = {
  routes: require('../routes/webhook.routes'),
  controller: require('../controllers/webhook.controller'),
};

// Notifications & Presence Domain Module
exports.notificationsModule = {
  notificationRoutes: require('../routes/notification.routes'),
  presenceRoutes: require('../routes/presence.routes'),
  notificationController: require('../controllers/notification.controller'),
  presenceController: require('../controllers/presence.controller'),
  notificationModel: require('../models/Notification'),
};
