/**
 * IntegrationActionRegistry — central registry mapping outbound actions
 * to provider adapters and execution handlers.
 */
class IntegrationActionRegistry {
  constructor() {
    this.actions = new Map();
  }

  /**
   * Register an action handler for a provider.
   * @param {string} provider - e.g. 'github'
   * @param {string} action - e.g. 'approve_pr'
   * @param {Function} handlerFn - async (accessToken, resource, payload) => result
   * @param {Object} metadata - { description, requiredFields }
   */
  registerAction(provider, action, handlerFn, metadata = {}) {
    const actionKey = `${provider}.${action}`;
    this.actions.set(actionKey, {
      provider,
      action,
      handlerFn,
      metadata,
    });
  }

  /**
   * Check if an action is supported for a provider.
   */
  supportsAction(provider, action) {
    const actionKey = `${provider}.${action}`;
    return this.actions.has(actionKey);
  }

  /**
   * Get action registration details.
   */
  getAction(provider, action) {
    const actionKey = `${provider}.${action}`;
    return this.actions.get(actionKey) || null;
  }

  /**
   * Execute a registered action.
   */
  async executeAction(provider, action, accessToken, resource, payload = {}) {
    const registration = this.getAction(provider, action);
    if (!registration) {
      throw new Error(`Unsupported action '${action}' for provider '${provider}'`);
    }

    return await registration.handlerFn(accessToken, resource, payload);
  }

  /**
   * List all registered actions grouped by provider.
   */
  listActions(provider = null) {
    const result = [];
    for (const [key, reg] of this.actions.entries()) {
      if (!provider || reg.provider === provider) {
        result.push({
          actionKey: key,
          provider: reg.provider,
          action: reg.action,
          metadata: reg.metadata,
        });
      }
    }
    return result;
  }
}

module.exports = new IntegrationActionRegistry();
