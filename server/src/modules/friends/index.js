const friendController = require('./interfaces/friend.controller');
const friendRoutes = require('./interfaces/friend.routes');
const Friend = require('../../models/Friend');

module.exports = {
  interfaces: {
    friendController,
    friendRoutes,
  },
  infrastructure: {
    friendModel: Friend,
  },
};
