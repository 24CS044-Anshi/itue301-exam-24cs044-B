// Forwards rejected promises to the global error handler (Express 4)
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
