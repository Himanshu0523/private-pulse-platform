const WorkspaceIntegration = require('../models/WorkspaceIntegration');

class WorkspaceResolverService {
  /**
   * Resolve WorkspaceIntegration from a GitHub webhook payload.
   * Strategy (in priority order):
   *   1. GitHub App installation ID
   *   2. Repository numeric ID
   *   3. Repository full name (e.g. "acme/api")
   */
  async resolveFromGitHubWebhook(payload) {
    // 1. GitHub App installation ID
    if (payload.installation?.id) {
      const wi = await WorkspaceIntegration.findOne({
        'configuration.installationId': String(payload.installation.id),
        status: 'ACTIVE',
      }).populate('workspaceId');
      if (wi) return wi;
    }

    // 2. Repository numeric ID
    if (payload.repository?.id) {
      const wi = await WorkspaceIntegration.findOne({
        'configuration.repositories': String(payload.repository.id),
        status: 'ACTIVE',
      }).populate('workspaceId');
      if (wi) return wi;
    }

    // 3. Repository full name
    if (payload.repository?.full_name) {
      const wi = await WorkspaceIntegration.findOne({
        'configuration.repositories': payload.repository.full_name,
        status: 'ACTIVE',
      }).populate('workspaceId');
      if (wi) return wi;
    }

    return null;
  }

  /**
   * Resolve WorkspaceIntegration from a custom webhook ID embedded in the URL.
   */
  async resolveFromWebhookId(webhookId) {
    return WorkspaceIntegration.findOne({
      'configuration.webhookId': webhookId,
      status: 'ACTIVE',
    }).populate('workspaceId');
  }
}

module.exports = new WorkspaceResolverService();
