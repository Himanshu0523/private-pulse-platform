const dataExportController = require('./interfaces/data-export.controller');
const dataDeletionController = require('./interfaces/data-deletion.controller');
const complianceRoutes = require('./interfaces/compliance.routes');

module.exports = {
  interfaces: {
    dataExportController,
    dataDeletionController,
    complianceRoutes,
  },
};
