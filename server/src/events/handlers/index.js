const eventBus = require('../event.bus');

function registerEventHandlers() {
  eventBus.subscribe('user.registered', (payload) => {
    console.log('[EventBus] User registered event:', payload?.email);
  });
}

module.exports = registerEventHandlers;
