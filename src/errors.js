const ERRORS = {
  invalid_request: { status: 400, message: 'The request is invalid.' },
  unauthorized: { status: 401, message: 'A valid API key is required.' },
  not_found: { status: 404, message: 'Not found.' },
  rate_limited: { status: 429, message: 'Too many requests. Try again in a minute.' },
  quota_exceeded: { status: 429, message: 'Today\'s knowledge search limit has been reached. Try again tomorrow.' },
  internal_error: { status: 500, message: 'Knowledge search failed. Try again later.' },
  upstream_error: { status: 502, message: 'Knowledge search returned an invalid response. Try again later.' },
  ai_disabled: { status: 503, message: 'Knowledge search is switched off for this knowledge base.' },
  ai_unavailable: { status: 503, message: 'Knowledge search is temporarily unavailable. Try again later.' },
  ai_timeout: { status: 504, message: 'Knowledge search took too long to respond. Try again.' },
};

class SearchError extends Error {
  constructor(code) {
    super(code);
    this.name = 'SearchError';
    this.code = code;
  }
}

function errorBody(code, message = ERRORS[code].message) {
  return { status: 'error', code, message };
}

function sendError(res, code, message) {
  return res.status(ERRORS[code].status).json(errorBody(code, message));
}

module.exports = { ERRORS, SearchError, errorBody, sendError };
