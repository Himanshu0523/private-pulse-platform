class DomainEvent {
  constructor(name, payload) {
    this.name = name;
    this.payload = payload;
    this.occurredOn = new Date();
  }
}

module.exports = DomainEvent;
