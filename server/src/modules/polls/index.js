const pollController = require('./interfaces/poll.controller');
const pollRoutes = require('./interfaces/poll.routes');
const Poll = require('../../models/Poll');

module.exports = {
  interfaces: {
    pollController,
    pollRoutes,
  },
  infrastructure: {
    pollModel: Poll,
  },
};
