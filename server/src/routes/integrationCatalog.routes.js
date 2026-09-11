const express = require('express');
const router = express.Router();
const catalogController = require('../controllers/integrationCatalog.controller');
const authMiddleware = require('../middleware/auth.middleware');

router.get('/catalog', catalogController.getCatalog);
router.get('/catalog/:key', catalogController.getCatalogItemByKey);
router.post('/catalog', authMiddleware, catalogController.createCatalogItem);
router.patch('/catalog/:key', authMiddleware, catalogController.updateCatalogItem);

module.exports = router;
