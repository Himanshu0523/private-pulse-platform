const IntegrationCatalog = require('../models/IntegrationCatalog');

// GET /api/integrations/catalog - Public active catalog listing
exports.getCatalog = async (req, res, next) => {
  try {
    const integrations = await IntegrationCatalog.find({
      status: { $in: ['ACTIVE', 'COMING_SOON'] }
    }).select('-__v');

    res.status(200).json({
      success: true,
      integrations,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/integrations/catalog/:key - Single catalog item details
exports.getCatalogItemByKey = async (req, res, next) => {
  try {
    const { key } = req.params;
    const integration = await IntegrationCatalog.findOne({ key }).select('-__v');
    if (!integration) {
      return res.status(404).json({ success: false, error: 'Integration not found' });
    }
    res.status(200).json({
      success: true,
      integration,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/integrations/catalog - Admin create new integration
exports.createCatalogItem = async (req, res, next) => {
  try {
    const existing = await IntegrationCatalog.findOne({ key: req.body.key });
    if (existing) {
      return res.status(400).json({ success: false, error: 'Integration key already exists' });
    }

    const item = new IntegrationCatalog(req.body);
    await item.save();

    res.status(201).json({
      success: true,
      integration: item,
    });
  } catch (error) {
    next(error);
  }
};

// PATCH /api/integrations/catalog/:key - Admin update integration definition
exports.updateCatalogItem = async (req, res, next) => {
  try {
    const { key } = req.params;
    if (req.body.key && req.body.key !== key) {
      return res.status(400).json({ success: false, error: 'Integration key cannot be changed after creation' });
    }

    const item = await IntegrationCatalog.findOne({ key });
    if (!item) {
      return res.status(404).json({ success: false, error: 'Integration not found' });
    }

    Object.assign(item, req.body);
    await item.save();

    res.status(200).json({
      success: true,
      integration: item,
    });
  } catch (error) {
    next(error);
  }
};
