const crypto = require('crypto');
const { sendError } = require('./errors');

// Both values are hashed first so timingSafeEqual always compares equal
// lengths: the time taken reveals neither the key nor its length.
function apiKeyMatches(given, expected) {
  if (typeof expected !== 'string' || !expected || typeof given !== 'string' || !given) return false;
  const a = crypto.createHash('sha256').update(given).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

function bearerToken(req) {
  const match = /^Bearer\s+(\S+)\s*$/i.exec(req.get('authorization') || '');
  return match ? match[1] : null;
}

// Fails closed: no configured key, no header or a wrong key are all 401.
function requireApiKey(expectedKey) {
  return (req, res, next) => (apiKeyMatches(bearerToken(req), expectedKey) ? next() : sendError(res, 'unauthorized'));
}

module.exports = { apiKeyMatches, bearerToken, requireApiKey };
