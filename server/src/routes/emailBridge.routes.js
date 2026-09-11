const express = require('express');
const router = express.Router();
const emailBridgeService = require('../services/emailBridge.service');

/**
 * POST /api/integrations/email-bridge/activate
 * Activate email bridge for a channel — generates a unique email address.
 * Body: { channelId, workspaceId }
 */
router.post('/email-bridge/activate', async (req, res) => {
  try {
    const { channelId, workspaceId } = req.body;

    if (!channelId || !workspaceId) {
      return res.status(400).json({ error: 'channelId and workspaceId are required' });
    }

    const result = await emailBridgeService.activateChannel(channelId, workspaceId, req.userId);

    return res.status(201).json({
      success: true,
      emailAddress: result.emailAddress,
      channelId: result.channelId,
      isActive: result.isActive,
    });
  } catch (err) {
    console.error('[emailBridge] Activate error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

/**
 * DELETE /api/integrations/email-bridge/:channelId
 * Deactivate email bridge for a channel.
 */
router.delete('/email-bridge/:channelId', async (req, res) => {
  try {
    const { channelId } = req.params;
    const result = await emailBridgeService.deactivateChannel(channelId);

    if (!result) {
      return res.status(404).json({ error: 'Email bridge not found for this channel' });
    }

    return res.status(200).json({
      success: true,
      channelId: result.channelId,
      isActive: result.isActive,
    });
  } catch (err) {
    console.error('[emailBridge] Deactivate error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

/**
 * GET /api/integrations/email-bridge/:channelId
 * Get email bridge info for a channel.
 */
router.get('/email-bridge/:channelId', async (req, res) => {
  try {
    const { channelId } = req.params;
    const info = await emailBridgeService.getChannelInfo(channelId);

    if (!info) {
      return res.status(404).json({ error: 'Email bridge not configured for this channel' });
    }

    return res.status(200).json({
      success: true,
      emailAddress: info.emailAddress,
      channelId: info.channelId,
      isActive: info.isActive,
      policy: info.policy,
      stats: info.stats,
      createdAt: info.createdAt,
    });
  } catch (err) {
    console.error('[emailBridge] GetInfo error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

/**
 * PATCH /api/integrations/email-bridge/:channelId/policy
 * Update sender policy for a channel's email bridge.
 * Body: { allowedSenderDomains?, blockedSenderDomains?, maxEmailSizeBytes?, spamScoreThreshold? }
 */
router.patch('/email-bridge/:channelId/policy', async (req, res) => {
  try {
    const { channelId } = req.params;
    const policyUpdate = req.body;

    const result = await emailBridgeService.updatePolicy(channelId, policyUpdate);

    if (!result) {
      return res.status(404).json({ error: 'Email bridge not found for this channel' });
    }

    return res.status(200).json({
      success: true,
      channelId: result.channelId,
      policy: result.policy,
    });
  } catch (err) {
    console.error('[emailBridge] UpdatePolicy error:', err.message);
    return res.status(500).json({ error: err.message });
  }
});

module.exports = router;
