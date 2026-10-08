const IntegrationRoutingRule = require('../models/IntegrationRoutingRule');
const WorkspaceMember = require('../models/WorkspaceMember');

async function checkWorkspaceAccess(workspaceId, userId, requiredRoles = null) {
  if (!workspaceId) {
    const err = new Error('workspaceId is required');
    err.statusCode = 400;
    throw err;
  }
  const membership = await WorkspaceMember.findOne({ workspace: workspaceId, user: userId });
  if (!membership) {
    const err = new Error('Access denied: You are not a member of this workspace');
    err.statusCode = 403;
    throw err;
  }
  if (requiredRoles && !requiredRoles.includes(membership.role)) {
    const err = new Error(`Access denied: Requires one of roles: [${requiredRoles.join(', ')}]`);
    err.statusCode = 403;
    throw err;
  }
  return membership;
}

/**
 * GET /api/integrations/routing/:workspaceId
 * List all routing rules for a workspace.
 */
exports.listRules = async (req, res) => {
  try {
    const { workspaceId } = req.params;
    const { integrationId, isActive } = req.query;

    await checkWorkspaceAccess(workspaceId, req.user._id);

    const query = { workspaceId };
    if (integrationId) query.integrationId = integrationId;
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const rules = await IntegrationRoutingRule.find(query)
      .populate('integrationId', 'name key provider icon')
      .populate('channelId', 'name type')
      .sort({ createdAt: -1 });

    return res.status(200).json({ rules });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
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

    await checkWorkspaceAccess(workspaceId, req.user._id, ['owner', 'admin', 'moderator']);

    const Conversation = require('../models/Conversation');
    const conversation = await Conversation.findOne({ _id: channelId, workspace: workspaceId });
    if (!conversation) {
      return res.status(400).json({ message: 'Target channel does not exist in this workspace' });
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
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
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

    const existingRule = await IntegrationRoutingRule.findById(ruleId);
    if (!existingRule) {
      return res.status(404).json({ message: 'Routing rule not found' });
    }

    await checkWorkspaceAccess(existingRule.workspaceId, req.user._id, ['owner', 'admin', 'moderator']);

    const updates = {};
    if (isActive !== undefined) updates.isActive = Boolean(isActive);
    if (allowedEventTypes !== undefined) updates.allowedEventTypes = allowedEventTypes;
    if (channelId) updates.channelId = channelId;

    const rule = await IntegrationRoutingRule.findByIdAndUpdate(
      ruleId,
      { $set: updates },
      { returnDocument: 'after' }
    ).populate('integrationId', 'name key').populate('channelId', 'name');

    return res.status(200).json({ rule });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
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
    const existingRule = await IntegrationRoutingRule.findById(ruleId);
    if (!existingRule) {
      return res.status(404).json({ message: 'Routing rule not found' });
    }

    await checkWorkspaceAccess(existingRule.workspaceId, req.user._id, ['owner', 'admin', 'moderator']);

    await IntegrationRoutingRule.findByIdAndDelete(ruleId);
    return res.status(200).json({ message: 'Routing rule removed' });
  } catch (err) {
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
    console.error('[integrationRouting] deleteRule error:', err);
    return res.status(500).json({ message: 'Failed to delete routing rule', error: err.message });
  }
};
