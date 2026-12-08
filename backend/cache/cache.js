const NodeCache = require('node-cache');

// 60-second TTL for cached data
const cache = new NodeCache({ stdTTL: 60, checkperiod: 120 });
const DOCTORS_KEY = 'doctors:all';

module.exports = { cache, DOCTORS_KEY };
