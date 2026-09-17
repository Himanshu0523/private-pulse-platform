const express = require('express');
const router = express.Router();
const authMiddleware = require('../middleware/auth.middleware');
const dataResidencyService = require('../services/data-residency.service');
const retentionConfig = require('../config/data-retention.config');
const Workspace = require('../models/Workspace');

/**
 * GET /api/compliance/residency
 * Get current user data region & migration status
 */
router.get('/residency', authMiddleware, async (req, res) => {
  try {
    const residency = await dataResidencyService.getUserResidency(req.user._id);
    return res.json({ success: true, residency });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

/**
 * POST /api/compliance/residency/migrate
 * Request a 30-day regional data migration
 */
router.post('/residency/migrate', authMiddleware, async (req, res) => {
  try {
    const { targetRegion } = req.body;
    if (!targetRegion) {
      return res.status(400).json({ success: false, message: 'targetRegion is required' });
    }
    const result = await dataResidencyService.requestRegionMigration(req.user._id, targetRegion);
    return res.json({ success: true, ...result });
  } catch (err) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

/**
 * GET /api/compliance/retention-policies
 * Get list of available retention policies and defaults
 */
router.get('/retention-policies', authMiddleware, async (req, res) => {
  return res.json({
    success: true,
    policies: retentionConfig.policies,
    regions: retentionConfig.regionalDefaults
  });
});

/**
 * GET /api/compliance/dashboard (Admin View)
 * Retention & compliance metrics
 */
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    const WorkspaceMember = require('../models/WorkspaceMember');
    const adminMembership = await WorkspaceMember.findOne({
      user: req.user._id,
      role: { $in: ['owner', 'admin'] }
    });

    if (!adminMembership) {
      return res.status(403).json({ success: false, message: 'Access denied: Requires administrator privileges' });
    }

    const workspacesCount = await Workspace.countDocuments();
    const workspacePolicies = await Workspace.aggregate([
      { $group: { _id: "$settings.retentionPolicy", count: { $sum: 1 } } }
    ]);
    const workspaceRegions = await Workspace.aggregate([
      { $group: { _id: "$settings.dataRegion", count: { $sum: 1 } } }
    ]);

    return res.json({
      success: true,
      stats: {
        totalWorkspaces: workspacesCount,
        policiesBreakdown: workspacePolicies,
        regionsBreakdown: workspaceRegions,
        lastPurgeExecution: new Date()
      }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
