/**
 * Data Retention Policy Configuration
 * Defines retention periods and regional defaults for GDPR/compliance.
 */
module.exports = {
  policies: {
    forever: { days: null, label: 'Keep forever', description: 'Messages are never automatically deleted.' },
    '1year': { days: 365, label: '1 year', description: 'Messages older than 1 year are automatically purged.' },
    '90days': { days: 90, label: '90 days', description: 'Messages older than 90 days are automatically purged.' },
    '30days': { days: 30, label: '30 days', description: 'Messages older than 30 days are automatically purged.' },
  },

  defaultPolicy: 'forever',

  /**
   * Regional metadata (for future multi-region support).
   * Currently used as a tag on User/Workspace documents.
   */
  regions: {
    us: {
      label: 'United States',
      defaultRetention: 'forever',
      flag: '🇺🇸',
    },
    eu: {
      label: 'European Union',
      defaultRetention: '1year',
      flag: '🇪🇺',
    },
    apac: {
      label: 'Asia-Pacific',
      defaultRetention: 'forever',
      flag: '🌏',
    },
  },

  /**
   * Returns the retention days for a given policy key.
   * Returns null for 'forever' (no purge).
   */
  getRetentionDays(policyKey) {
    const policy = this.policies[policyKey];
    return policy ? policy.days : null;
  },

  /**
   * Returns the cutoff date for a given policy.
   * Messages created before this date should be purged.
   * Returns null for 'forever' policy.
   */
  getCutoffDate(policyKey) {
    const days = this.getRetentionDays(policyKey);
    if (days === null) return null;
    return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  },
};
