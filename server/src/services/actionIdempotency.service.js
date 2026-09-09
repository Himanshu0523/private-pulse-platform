const crypto = require('crypto');

/**
 * ActionIdempotencyService — prevents duplicate action executions (e.g. double-clicking "Approve PR").
 */
class ActionIdempotencyService {
  constructor() {
    this.cache = new Map();
    this.DEFAULT_TTL_MS = 24 * 3600 * 1000; // 24 hours
  }

  /**
   * Derive a deterministic idempotency key if none provided by client.
   */
  generateKey({ workspaceId, userId, integrationKey, action, resource }) {
    const resourceKey = typeof resource === 'object'
      ? `${resource.owner || ''}/${resource.repo || ''}#${resource.pullNumber || resource.issueNumber || resource.id || ''}`
      : String(resource || '');

    const raw = `${workspaceId}:${userId}:${integrationKey}:${action}:${resourceKey}`;
    const hash = crypto.createHash('sha256').update(raw).digest('hex').substring(0, 16);
    return `action:idempotency:${hash}`;
  }

  /**
   * Check if action is already processing or completed.
   * Returns cached result if present, or null if first execution.
   */
  check(key) {
    if (!key || !this.cache.has(key)) {
      return null;
    }
    const entry = this.cache.get(key);
    if (Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return entry;
  }

  /**
   * Lock an action key in PROCESSING state.
   */
  start(key) {
    this.cache.set(key, {
      status: 'PROCESSING',
      startedAt: new Date(),
      expiresAt: Date.now() + 60 * 1000, // 1 min lock for processing
    });
  }

  /**
   * Record COMPLETED status and cache result payload.
   */
  complete(key, result) {
    this.cache.set(key, {
      status: 'COMPLETED',
      result,
      completedAt: new Date(),
      expiresAt: Date.now() + this.DEFAULT_TTL_MS,
    });
  }

  /**
   * Clear lock on failure.
   */
  fail(key) {
    this.cache.delete(key);
  }
}

module.exports = new ActionIdempotencyService();
