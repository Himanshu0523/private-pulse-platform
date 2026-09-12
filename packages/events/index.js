const base = require('./base');
const chat = require('./chat.events');
const presence = require('./presence.events');
const call = require('./call.events');
const workspace = require('./workspace.events');

module.exports = {
  ...base,
  chat,
  presence,
  call,
  workspace,
};
