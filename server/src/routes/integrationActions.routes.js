const express = require('express');
const router = express.Router();
const controller = require('../controllers/integrationActions.controller');

router.post('/actions', controller.executeAction);

module.exports = router;
