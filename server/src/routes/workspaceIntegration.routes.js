const express = require('express');
const router = express.Router({ mergeParams: true });
const controller = require('../controllers/workspaceIntegration.controller');
const authMiddleware = require('../middleware/auth.middleware');
const workspaceMiddleware = require('../middleware/workspace.middleware');
const { requirePermission } = require('../middleware/permission.middleware');
const {
  validateConnectIntegration,
  validateUpdateIntegration,
} = require('../validators/integration.validator');

router.use(authMiddleware);
router.use(workspaceMiddleware);

router.get('/', controller.getWorkspaceIntegrations);
router.post('/', requirePermission('integration.manage'), validateConnectIntegration, controller.connectWorkspaceIntegration);
router.patch('/:integrationId', requirePermission('integration.manage'), validateUpdateIntegration, controller.updateWorkspaceIntegration);
router.delete('/:integrationId', requirePermission('integration.manage'), controller.disconnectWorkspaceIntegration);

module.exports = router;
