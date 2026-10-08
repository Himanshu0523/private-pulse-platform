const workspaceIntegrationController = require('./interfaces/workspace-integration.controller');
const webhookController = require('./interfaces/webhook.controller');
const customWebhookController = require('./interfaces/custom-webhook.controller');
const emailWebhookController = require('./interfaces/email-webhook.controller');
const actionsController = require('./interfaces/actions.controller');
const catalogController = require('./interfaces/catalog.controller');
const eventsController = require('./interfaces/events.controller');
const routingController = require('./interfaces/routing.controller');
const integrationRoutes = require('./interfaces/integration.routes');

module.exports = {
  interfaces: {
    workspaceIntegrationController,
    webhookController,
    customWebhookController,
    emailWebhookController,
    actionsController,
    catalogController,
    eventsController,
    routingController,
    integrationRoutes,
  },
};
