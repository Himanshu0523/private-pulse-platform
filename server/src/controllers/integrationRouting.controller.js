const IntegrationRoutingRule = require('../models/IntegrationRoutingRule');

/**
 * GET /api/integrations/routing/:workspaceId
 * List all routing rules for a workspace.
 */
exports.listRules = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { integrationId, isActive } = req.query;

    const query = { workspaceId };
    if (integrationId) query.integrationId = integrationId;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const rules = await IntegrationRoutingRule.find(query)
      .populate('integrationId', 'name key provider icon')
      .populate('channelId', 'name type')
      .sort({ createdAt: -1 });

    return res.status(200).json({ rules });
  } catch (err) {
    console.error('[integrationRouting] listRules error:', err);
    return res.status(500).json({ message: 'Failed to fetch routing rules', error: err.message });
  }
};

/**
 * POST /api/integrations/routing
 * Create a new routing rule (repository → channel mapping).
 */
exports.createRule = async (req, res) => {
  try {
    const {
      workspaceId,
      integrationId,
      externalResourceType,
      externalResourceId,
      channelId,
      allowedEventTypes,
    } = req.body;

    if (!workspaceId || !integrationId || !externalResourceId || !channelId) {
      return res.status(400).json({
        message: 'Missing required fields: workspaceId, integrationId, externalResourceId, channelId',
      });
    }

    const rule = await IntegrationRoutingRule.create({
      workspaceId,
      integrationId,
      externalResourceType: externalResourceType || 'repository',
      externalResourceId,
      channelId,
      allowedEventTypes: allowedEventTypes || [],
      createdBy: req.user?._id,
    });

    return res.status(201).json({ rule });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'A routing rule already exists for this resource' });
    }
    console.error('[integrationRouting] createRule error:', err);
    return res.status(500).json({ message: 'Failed to create routing rule', error: err.message });
  }
};

/**
 * PATCH /api/integrations/routing/:ruleId
 * Update (enable/disable or change event filters).
 */
exports.updateRule = async (req, res) => {
  try {
    const { ruleId } = req.params;
    const { isActive, allowedEventTypes, channelId } = req.body;

    const updates = {};
    if (isActive !== undefined) updates.isActive = Boolean(isActive);
    if (allowedEventTypes !== undefined) updates.allowedEventTypes = allowedEventTypes;
    if (channelId) updates.channelId = channelId;

    const rule = await IntegrationRoutingRule.findByIdAndUpdate(
      ruleId,
      { $set: updates },
      { new: true }
    ).populate('integrationId', 'name key').populate('channelId', 'name');

    if (!rule) {
      return res.status(404).json({ message: 'Routing rule not found' });
    }

    return res.status(200).json({ rule });
  } catch (err) {
    console.error('[integrationRouting] updateRule error:', err);
    return res.status(500).json({ message: 'Failed to update routing rule', error: err.message });
  }
};

/**
 * DELETE /api/integrations/routing/:ruleId
 * Remove a routing rule.
 */
exports.deleteRule = async (req, res) => {
  try {
    const { ruleId } = req.params;
    const rule = await IntegrationRoutingRule.findByIdAndDelete(ruleId);
    if (!rule) {
      return res.status(404).json({ message: 'Routing rule not found' });
    }
    return res.status(200).json({ message: 'Routing rule removed' });
  } catch (err) {
    console.error('[integrationRouting] deleteRule error:', err);
    return res.status(500).json({ message: 'Failed to delete routing rule', error: err.message });
  }
};
