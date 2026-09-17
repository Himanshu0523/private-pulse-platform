const express = require('express');
const router = express.Router();
const healthController = require('../controllers/health.controller');

router.get('/', (req, res) => {
  res.status(200).json({
    name: 'Pulse Platform API',
    status: 'online',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

router.get('/health', healthController.healthCheck);
router.get('/liveness', healthController.liveness);
router.get('/readiness', healthController.readiness);

module.exports = router;