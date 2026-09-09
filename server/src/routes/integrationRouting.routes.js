const express = require('express');
const router = express.Router();
const routingController = require('../controllers/integrationRouting.controller');

// Routing Rules CRUD
router.get('/routing/:workspaceId', routingController.listRules);
router.post('/routing', routingController.createRule);
router.patch('/routing/:ruleId', routingController.updateRule);
router.delete('/routing/:ruleId', routingController.deleteRule);

module.exports = router;
