const { SearchError, sendError } = require('./errors');

const MAX_QUERY_CHARS = 500;
const DEFAULT_LIMIT = 3;
const MAX_LIMIT = 5;

// { query, limit } or { error } with a message safe to return.
function parseSearchRequest(body) {
  const { query, limit } = body || {};
  if (typeof query !== 'string' || !query.trim()) return { error: 'query must be a non-empty string.' };
  if (query.length > MAX_QUERY_CHARS) return { error: `query must be at most ${MAX_QUERY_CHARS} characters.` };
  if (limit !== undefined && (typeof limit !== 'number' || !Number.isFinite(limit))) return { error: 'limit must be a number.' };
  const requested = limit === undefined ? DEFAULT_LIMIT : Math.floor(limit);
  return { query: query.trim(), limit: Math.min(MAX_LIMIT, Math.max(1, requested)) };
}

function createSearchHandler(konectClient) {
  return async (req, res) => {
    const parsed = parseSearchRequest(req.body);
    if (parsed.error) return sendError(res, 'invalid_request', parsed.error);
    try {
      const found = await konectClient.search({ query: parsed.query, limit: parsed.limit });
      return res.json({ status: found.status, query: parsed.query, results: found.results, ...(found.status === 'no_results' ? { nearest: found.nearest } : {}) });
    } catch (error) {
      if (error instanceof SearchError) return sendError(res, error.code);
      console.error(`Knowledge search failed: ${error?.name || 'Error'}`);
      return sendError(res, 'internal_error');
    }
  };
}

module.exports = { createSearchHandler, parseSearchRequest, MAX_QUERY_CHARS, MAX_LIMIT };
