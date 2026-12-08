const EventEmitter = require('events');

class AppointmentEvents extends EventEmitter {
  constructor() {
    super();
    // An 'error' event with no listener would crash the process, so always have one.
    this.on('error', (err) => console.error('[EVENTS] error event:', err.message));
  }
}

// Single shared instance
module.exports = new AppointmentEvents();
