const WorkspaceIntegration = require('../models/WorkspaceIntegration');
const IntegrationCatalog = require('../models/IntegrationCatalog');

// GET /api/workspaces/:workspaceId/integrations - List integrations for workspace
exports.getWorkspaceIntegrations = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;
    const integrations = await WorkspaceIntegration.find({ workspaceId })
      .populate('integrationId', 'key name description provider icon category capabilities authType')
      .select('-configuration.webhookSecretHash')
      .lean();

    const formatted = integrations.map(item => ({
      id: item._id,
      integrationKey: item.integrationId?.key,
      name: item.integrationId?.name,
      icon: item.integrationId?.icon,
      status: item.status,
      healthStatus: item.healthStatus,
      connectedAt: item.connectedAt,
      lastWebhookAt: item.usage?.lastWebhookAt,
      configuration: {
        repositories: item.configuration?.repositories || [],
        installationId: item.configuration?.installationId,
        customSettings: item.configuration?.customSettings || {},
      },
    }));

    res.status(200).json({
      success: true,
      integrations: formatted,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/workspaces/:workspaceId/integrations - Connect an integration to workspace
exports.connectWorkspaceIntegration = async (req, res, next) => {
  try {
    const { workspaceId } = req.params;
    const { integrationKey, configuration } = req.body;
    const userId = req.user?._id || req.user?.id;

    const catalogItem = await IntegrationCatalog.findOne({ key: integrationKey });
    if (!catalogItem) {
      return res.status(404).json({ success: false, error: 'Integration catalog item not found' });
    }

    const existing = await WorkspaceIntegration.findOne({
      workspaceId,
      integrationId: catalogItem._id,
    });

    if (existing && existing.status !== 'REVOKED' && existing.status !== 'INACTIVE') {
      return res.status(400).json({ success: false, error: 'Integration already connected to this workspace' });
    }

    let connection;
    if (existing) {
      existing.status = 'ACTIVE';
      existing.connectedBy = userId;
      existing.connectedAt = new Date();
      existing.configuration = configuration || {};
      existing.healthStatus = 'HEALTHY';
      connection = await existing.save();
    } else {
      connection = new WorkspaceIntegration({
        workspaceId,
        integrationId: catalogItem._id,
        connectedBy: userId,
        status: 'ACTIVE',
        healthStatus: 'HEALTHY',
        configuration: configuration || {},
      });
      await connection.save();
    }

    res.status(201).json({
      success: true,
      integration: {
        id: connection._id,
        integrationKey: catalogItem.key,
        name: catalogItem.name,
        status: connection.status,
        healthStatus: connection.healthStatus,
        connectedAt: connection.connectedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/workspaces/:workspaceId/integrations/:integrationId - Update workspace integration configuration
exports.updateWorkspaceIntegration = async (req, res, next) => {
  try {
    const { workspaceId, integrationId } = req.params;
    const { configuration, status } = req.body;

    const connection = await WorkspaceIntegration.findOne({ _id: integrationId, workspaceId });
    if (!connection) {
      return res.status(404).json({ success: false, error: 'Workspace integration connection not found' });
    }

    if (configuration) {
      connection.configuration = { ...connection.configuration, ...configuration };
    }
    if (status) {
      connection.status = status;
    }

    await connection.save();

    res.status(200).json({
      success: true,
      integration: connection,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/workspaces/:workspaceId/integrations/:integrationId - Disconnect integration
exports.disconnectWorkspaceIntegration = async (req, res, next) => {
  try {
    const { workspaceId, integrationId } = req.params;

    const connection = await WorkspaceIntegration.findOne({ _id: integrationId, workspaceId });
    if (!connection) {
      return res.status(404).json({ success: false, error: 'Workspace integration connection not found' });
    }

    connection.status = 'INACTIVE';
    await connection.save();

    res.status(200).json({
      success: true,
      message: 'Integration disconnected successfully',
    });
  } catch (error) {
    next(error);
  }
};
