const ConsumerState = require('../state/consumer.state');

module.exports = {
  createConsumerState: (id, options) => new ConsumerState(id, options),
};
