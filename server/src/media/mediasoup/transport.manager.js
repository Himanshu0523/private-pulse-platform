const TransportState = require('../state/transport.state');

module.exports = {
  createTransportState: (id, options) => new TransportState(id, options),
};
