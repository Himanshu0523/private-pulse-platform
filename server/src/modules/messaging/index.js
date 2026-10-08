/**
 * Messaging Domain Module Entry Point
 * Exports domain rules, application use cases, and repository interfaces.
 */

const messageRules = require('./domain/message.rules');
const messageRepository = require('./infrastructure/message.repository');
const sendMessageUseCase = require('./application/send-message.usecase');

module.exports = {
  domain: {
    rules: messageRules,
  },
  infrastructure: {
    messageRepository,
  },
  useCases: {
    sendMessage: sendMessageUseCase,
  },
};
