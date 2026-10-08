const authController = require('./interfaces/auth.controller');
const twoFactorController = require('./interfaces/2fa.controller');
const githubOAuthController = require('./interfaces/github-oauth.controller');
const authRoutes = require('./interfaces/auth.routes');
const User = require('../../models/User');

module.exports = {
  interfaces: {
    authController,
    twoFactorController,
    githubOAuthController,
    authRoutes,
  },
  infrastructure: {
    userModel: User,
  },
};
