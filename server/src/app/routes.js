const express = require('express');
const router = express.Router();

const healthRoutes = require('../routes/health.routes');
const keyRoutes = require('../routes/key.routes');
const authMiddleware = require('../middleware/auth.middleware');
const auditMiddleware = require('../middleware/audit.middleware');
const { generalLimiter } = require('../middleware/rateLimiter');
const { metricsHandler } = require('../utils/metrics');

const {
  authModule,
  chatModule,
  callsModule,
  filesModule,
  aiModule,
  friendsModule,
  workspaceModule,
  knowledgeModule,
  webhooksModule,
  notificationsModule,
} = require('../modules');

function setupRoutes(app) {
  app.use('/', healthRoutes);
  app.use('/api', healthRoutes);
  app.get('/metrics', metricsHandler);
  app.get('/api/csrf-token', (req, res) => {
    return res.status(200).json({
      success: true,
      csrfToken: req.csrfToken,
    });
  });

  // Baseline rate limit for all API routes
  app.use('/api', generalLimiter);

  // Unauthenticated / Public API routes
  app.use('/api/auth', authModule.routes);
  app.use('/api/webhooks', webhooksModule.routes);
  app.use('/api/integrations', require('../routes/integrationCatalog.routes'));
  app.use('/api/docs', require('../routes/docs.routes'));

  // Protected API routes
  app.use('/api', authMiddleware, auditMiddleware);

  app.use('/api/rooms', callsModule.roomRoutes);
  app.use('/api/users', authModule.userRoutes);
  app.use('/api/friends', friendsModule.routes);
  app.use('/api/calls', callsModule.callRoutes);
  app.use(require('../routes/temp'));
  app.use('/api/conversations', chatModule.conversationRoutes);
  app.use('/api/groups', chatModule.groupRoutes);
  app.use('/api/webrtc', callsModule.webrtcRoutes);
  app.use('/api/files', filesModule.routes);
  app.use('/api/notifications', notificationsModule.notificationRoutes);
  app.use('/api/presence', notificationsModule.presenceRoutes);
  app.use('/api/keys', keyRoutes);
  app.use('/api/ai', aiModule.routes);
  app.use('/api/workspaces', workspaceModule.routes);
  app.use('/api/workspaces/:workspaceId/integrations', require('../routes/workspaceIntegration.routes'));
  app.use('/api/knowledge', knowledgeModule.routes);
  app.use('/api/messages/:messageId/thread', chatModule.threadRoutes);
  app.use('/api/messages', chatModule.scheduledMessageRoutes);
  app.use('/api/messages', chatModule.messageRoutes);
  app.use('/api/polls', chatModule.pollRoutes);
  app.use('/api/compliance', require('../routes/compliance.routes'));
  app.use('/api/search', require('../routes/search.routes'));

  // Integration routing rules + event queries + GitHub Auth & Actions + Custom Webhooks
  app.use('/api/integrations', require('../routes/integrationRouting.routes'));
  app.use('/api/integrations', require('../routes/integrationEvents.routes'));
  app.use('/api/integrations', require('../routes/githubAuth.routes'));
  app.use('/api/integrations', require('../routes/integrationActions.routes'));
  app.use('/api/integrations', require('../routes/customWebhook.routes'));

  // Email Bridge management API
  app.use('/api/integrations', require('../routes/emailBridge.routes'));
}

module.exports = setupRoutes;
