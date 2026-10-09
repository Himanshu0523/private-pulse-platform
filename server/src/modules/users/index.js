const userController = require('./interfaces/user.controller');
const userRoutes = require('./interfaces/user.routes');
const User = require('../../models/User');

module.exports = {
  interfaces: {
    userController,
    userRoutes,
  },
  infrastructure: {
    userModel: User,
  },
};
