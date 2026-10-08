const ProducerState = require('../state/producer.state');

module.exports = {
  createProducerState: (id, options) => new ProducerState(id, options),
};
