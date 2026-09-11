const crypto = require('crypto');
const ChannelEmailAddress = require('../models/ChannelEmailAddress');
const Conversation = require('../models/Conversation');

const EMAIL_DOMAIN = process.env.EMAIL_BRIDGE_DOMAIN || 'pulse-mail.app';

/**
 * EmailBridgeService — manages channel ↔ email address mappings.
 */
class EmailBridgeService {
  /**
   * Generate a deterministic email address for a channel.
   * Format: ch-<sha256(channelId).slice(0,8)>@<domain>
   * @param {string} channelId - MongoDB ObjectId string
   * @returns {string}
   */
  generateEmailAddress(channelId) {
    const hash = crypto
      .createHash('sha256')
      .update(channelId.toString())
      .digest('hex')
      .slice(0, 8);
    return `ch-${hash}@${EMAIL_DOMAIN}`;
  }

  /**
   * Hash an email address for fast DB lookups.
   * @param {string} emailAddress
   * @returns {string}
   */
  hashAddress(emailAddress) {
    return crypto
      .createHash('sha256')
      .update(emailAddress.toLowerCase().trim())
      .digest('hex');
  }

  /**
   * Activate email bridge for a channel.
   * Creates a ChannelEmailAddress record with a deterministic address.
   * @param {string} channelId
   * @param {string} workspaceId
   * @param {string} userId - The user activating the bridge
   * @returns {Promise<Object>} The created ChannelEmailAddress
   */
  async activateChannel(channelId, workspaceId, userId) {
    // Verify channel exists
    const channel = await Conversation.findById(channelId);
    if (!channel) {
      throw new Error('Channel not found');
    }

    // Check if already activated
    const existing = await ChannelEmailAddress.findOne({ channelId });
    if (existing) {
      if (existing.isActive) {
        return existing;
      }
      // Reactivate
      existing.isActive = true;
      await existing.save();
      return existing;
    }

    const emailAddress = this.generateEmailAddress(channelId);
    const addressHash = this.hashAddress(emailAddress);

    const channelEmail = await ChannelEmailAddress.create({
      channelId,
      workspaceId,
      emailAddress,
      addressHash,
      isActive: true,
      createdBy: userId,
    });

    return channelEmail;
  }

  /**
   * Deactivate email bridge for a channel.
   * @param {string} channelId
   * @returns {Promise<Object|null>}
   */
  async deactivateChannel(channelId) {
    const record = await ChannelEmailAddress.findOneAndUpdate(
      { channelId },
      { $set: { isActive: false } },
      { returnDocument: 'after' }
    );
    return record;
  }

  /**
   * Resolve an email address to a channel.
   * Used by inbound webhook to find which channel an email is addressed to.
   * @param {string} emailAddress
   * @returns {Promise<Object|null>}
   */
  async resolveChannel(emailAddress) {
    const addressHash = this.hashAddress(emailAddress);
    const record = await ChannelEmailAddress.findOne({
      addressHash,
      isActive: true,
    });
    return record;
  }

  /**
   * Get email bridge info for a channel.
   * @param {string} channelId
   * @returns {Promise<Object|null>}
   */
  async getChannelInfo(channelId) {
    return ChannelEmailAddress.findOne({ channelId });
  }

  /**
   * Update sender policy for a channel's email bridge.
   * @param {string} channelId
   * @param {Object} policyUpdate - Partial policy object
   * @returns {Promise<Object|null>}
   */
  async updatePolicy(channelId, policyUpdate) {
    const updateFields = {};
    if (policyUpdate.allowedSenderDomains !== undefined) {
      updateFields['policy.allowedSenderDomains'] = policyUpdate.allowedSenderDomains;
    }
    if (policyUpdate.blockedSenderDomains !== undefined) {
      updateFields['policy.blockedSenderDomains'] = policyUpdate.blockedSenderDomains;
    }
    if (policyUpdate.maxEmailSizeBytes !== undefined) {
      updateFields['policy.maxEmailSizeBytes'] = policyUpdate.maxEmailSizeBytes;
    }
    if (policyUpdate.spamScoreThreshold !== undefined) {
      updateFields['policy.spamScoreThreshold'] = policyUpdate.spamScoreThreshold;
    }

    return ChannelEmailAddress.findOneAndUpdate(
      { channelId },
      { $set: updateFields },
      { returnDocument: 'after' }
    );
  }

  /**
   * Validate sender domain against channel policy.
   * @param {Object} channelEmailAddress - ChannelEmailAddress document
   * @param {string} senderDomain - The domain portion of the sender's email
   * @returns {{ allowed: boolean, reason?: string }}
   */
  validateSenderPolicy(channelEmailAddress, senderDomain) {
    const { policy } = channelEmailAddress;
    const domain = senderDomain.toLowerCase();

    // Check blocklist first (blocklist takes precedence)
    if (policy.blockedSenderDomains.length > 0) {
      if (policy.blockedSenderDomains.map(d => d.toLowerCase()).includes(domain)) {
        return { allowed: false, reason: `Sender domain "${domain}" is blocklisted` };
      }
    }

    // Check allowlist (empty allowlist = allow all)
    if (policy.allowedSenderDomains.length > 0) {
      if (!policy.allowedSenderDomains.map(d => d.toLowerCase()).includes(domain)) {
        return { allowed: false, reason: `Sender domain "${domain}" is not in the allowlist` };
      }
    }

    return { allowed: true };
  }

  /**
   * Increment email stats for a channel.
   * @param {string} channelId
   * @param {'received'|'rejected'} type
   */
  async incrementStats(channelId, type) {
    const inc = type === 'received'
      ? { 'stats.totalEmailsReceived': 1 }
      : { 'stats.totalEmailsRejected': 1 };

    const set = type === 'received'
      ? { 'stats.lastEmailAt': new Date() }
      : {};

    await ChannelEmailAddress.findOneAndUpdate(
      { channelId },
      { $inc: inc, $set: set }
    ).catch(e => console.error('[emailBridge] Stats update error:', e.message));
  }
}

module.exports = new EmailBridgeService();
