const express = require('express');
const router = express.Router();
const catalogController = require('../controllers/integrationCatalog.controller');

router.get('/catalog', catalogController.getCatalog);
router.get('/catalog/:key', catalogController.getCatalogItemByKey);
router.post('/catalog', catalogController.createCatalogItem);
router.patch('/catalog/:key', catalogController.updateCatalogItem);

module.exports = router;
