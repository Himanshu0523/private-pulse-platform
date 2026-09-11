const GitHubAdapter = require('../github/GitHubAdapter');
const SentryAdapter = require('../sentry/SentryAdapter');
const GenericWebhookAdapter = require('../generic/GenericWebhookAdapter');
const EmailAdapter = require('../email/EmailAdapter');

/**
 * IntegrationRegistry — singleton Map of provider key → adapter instance.
 * Pre-registers all built-in adapters. Additional providers can be added
 * by calling registerAdapter() at application startup.
 */
class IntegrationRegistry {
  constructor() {
    this._adapters = new Map();
    this._registerBuiltIns();
  }

  _registerBuiltIns() {
    this.registerAdapter('github', GitHubAdapter);
    this.registerAdapter('sentry', SentryAdapter);
    this.registerAdapter('generic', GenericWebhookAdapter);
    this.registerAdapter('email', EmailAdapter);
  }

  /**
   * Register a provider adapter instance.
   * @param {string} provider - Lowercase provider key (e.g. 'github')
   * @param {BaseAdapter} adapter - Instance of BaseAdapter
   */
  registerAdapter(provider, adapter) {
    if (!provider || typeof provider !== 'string') {
      throw new Error('Provider key must be a non-empty string');
    }
    this._adapters.set(provider.toLowerCase(), adapter);
  }

  /**
   * Get an adapter by provider key.
   * @param {string} provider
   * @returns {BaseAdapter}
   */
  getAdapter(provider) {
    const adapter = this._adapters.get(provider?.toLowerCase());
    if (!adapter) {
      throw new Error(`No adapter registered for provider: "${provider}"`);
    }
    return adapter;
  }

  /**
   * Check if an adapter exists for the given provider.
   * @param {string} provider
   * @returns {boolean}
   */
  hasAdapter(provider) {
    return this._adapters.has(provider?.toLowerCase());
  }

  /**
   * Get all registered adapters as { provider, adapter } pairs.
   */
  getAllAdapters() {
    return Array.from(this._adapters.entries()).map(([provider, adapter]) => ({
      provider,
      adapter,
      supportedEvents: adapter.getSupportedEvents(),
    }));
  }
}

// Export singleton
module.exports = new IntegrationRegistry();
