const express = require('express');
const router = express.Router();
const routingController = require('../controllers/integrationRouting.controller');
const authMiddleware = require('../middleware/auth.middleware');
const {
  validateCreateRoutingRule,
  validateUpdateRoutingRule,
} = require('../validators/integration.validator');

router.use(authMiddleware);

// Routing Rules CRUD
router.get('/routing/:workspaceId', routingController.listRules);
router.post('/routing', validateCreateRoutingRule, routingController.createRule);
router.patch('/routing/:ruleId', validateUpdateRoutingRule, routingController.updateRule);
router.delete('/routing/:ruleId', routingController.deleteRule);

module.exports = router;
