const mongoose = require('mongoose');

const oauthStateSchema = new mongoose.Schema({
  state: { type: String, unique: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  workspaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Workspace', required: true },
  provider: { type: String, required: true },
  expiresAt: { type: Date, index: { expires: 600 } }, // 10 minute TTL
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('OAuthState', oauthStateSchema);