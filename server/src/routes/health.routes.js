const express = require('express');
const router = express.Router();
const healthController = require('../controllers/health.controller');

router.get('/health', healthController.healthCheck);
router.get('/liveness', healthController.liveness);
router.get('/readiness', healthController.readiness);

module.exports = router;