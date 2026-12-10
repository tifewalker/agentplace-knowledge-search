const express = require('express');
const rateLimit = require('express-rate-limit');
const { requireApiKey } = require('./auth');
const { createSearchHandler } = require('./searchController');
const { demoSearchHandler } = require('./demoSearch');
const { errorBody, sendError } = require('./errors');

function createApp({ config, konectClient }) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxyHops);
  app.use(express.json({ limit: '10kb' }));

  // Runs before the key check so guessing keys is throttled too.
  const searchLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 60,
    message: errorBody('rate_limited'),
    standardHeaders: true,
    legacyHeaders: false,
  });

  // Public, so it gets its own, lower limit.
  const demoLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 30,
    message: errorBody('rate_limited'),
    standardHeaders: true,
    legacyHeaders: false,
  });

  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.post('/api/search', searchLimiter, requireApiKey(config.apiKey), createSearchHandler(konectClient));
  app.post('/api/demo-search', demoLimiter, demoSearchHandler);

  app.use((req, res) => sendError(res, 'not_found'));

  // Body-parser errors can quote the request body; only the type is used.
  // Express recognises an error handler by its four parameters.
  app.use((err, req, res, next) => {
    if (typeof err?.type === 'string' && err.type.startsWith('entity.')) {
      return sendError(res, 'invalid_request', err.type === 'entity.too.large' ? 'The request body is too large.' : 'The request body must be valid JSON.');
    }
    console.error(`Unhandled request error: ${err?.name || 'Error'}`);
    return sendError(res, 'internal_error');
  });

  return app;
}

module.exports = { createApp };
