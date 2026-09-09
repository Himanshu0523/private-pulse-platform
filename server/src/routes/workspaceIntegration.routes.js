const express = require('express');
const router = express.Router({ mergeParams: true });
const controller = require('../controllers/workspaceIntegration.controller');

router.get('/', controller.getWorkspaceIntegrations);
router.post('/', controller.connectWorkspaceIntegration);
router.patch('/:integrationId', controller.updateWorkspaceIntegration);
router.delete('/:integrationId', controller.disconnectWorkspaceIntegration);

module.exports = router;
