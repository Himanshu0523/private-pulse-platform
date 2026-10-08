const fileController = require('./interfaces/file.controller');
const fileRoutes = require('./interfaces/file.routes');
const File = require('../../models/File');

module.exports = {
  interfaces: {
    fileController,
    fileRoutes,
  },
  infrastructure: {
    fileModel: File,
  },
};
