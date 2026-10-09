const presenceController = require('./interfaces/presence.controller');
const presenceRoutes = require('./interfaces/presence.routes');
const presenceManager = require('../../infrastructure/redis/presence');

module.exports = {
  interfaces: {
    presenceController,
    presenceRoutes,
  },
  infrastructure: {
    presenceManager,
  },
};
