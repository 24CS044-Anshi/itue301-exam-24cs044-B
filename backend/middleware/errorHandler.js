// 404 for unknown routes
function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
}

// Global error handler (registered last). Never leaks stack traces to the client.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Mongoose validation error -> 400 with list of messages
  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ success: false, message: 'Validation failed', errors });
  }
  // Duplicate key (e.g. email already registered) -> 409
  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || err.keyValue || {});
    if (['doctorId', 'date', 'timeSlot'].every((field) => fields.includes(field))) {
      return res.status(409).json({
        success: false,
        message: 'This slot is already booked for the selected doctor',
      });
    }
    const field = fields[0] || 'field';
    return res.status(409).json({ success: false, message: `Duplicate value: ${field} already exists` });
  }
  // Invalid ObjectId -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ success: false, message: `Invalid value for ${err.path}` });
  }
  // Malformed JSON body -> 400
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Malformed JSON body' });
  }
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }

  console.error('[ERROR]', err.stack || err); // full detail only in server console
  res.status(err.status || 500).json({
    success: false,
    message: err.status && err.status < 500 ? err.message : 'Internal server error',
  });
}

module.exports = { notFound, errorHandler };
