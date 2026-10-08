class EventDispatcher {
  constructor() {
    this.handlers = new Map();
  }

  register(eventName, handler) {
    if (!this.handlers.has(eventName)) {
      this.handlers.set(eventName, []);
    }
    this.handlers.get(eventName).push(handler);
  }

  async dispatch(eventName, socket, data) {
    if (this.handlers.has(eventName)) {
      const callbacks = this.handlers.get(eventName);
      for (const callback of callbacks) {
        try {
          await callback(socket, data);
        } catch (err) {
          console.error(`[EventDispatcher] Error in ${eventName} handler:`, err);
        }
      }
    }
  }
}

module.exports = new EventDispatcher();
