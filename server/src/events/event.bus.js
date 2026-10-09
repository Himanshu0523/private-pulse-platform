const EventEmitter = require('events');

class EventBus extends EventEmitter {
  publish(event) {
    this.emit(event.name, event.payload);
  }

  subscribe(eventName, handler) {
    this.on(eventName, handler);
  }
}

module.exports = new EventBus();
