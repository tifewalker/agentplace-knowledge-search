const { SearchError } = require('./errors');

function errorCodeFor(status, upstreamCode) {
  if (status === 429) return upstreamCode === 'quota_exceeded' ? 'quota_exceeded' : 'rate_limited';
  if (status === 503) return upstreamCode === 'ai_disabled' ? 'ai_disabled' : 'ai_unavailable';
  if (status === 504) return 'ai_timeout';
  // KONECT refusing this service's key is a deployment problem, not the caller's.
  if (status === 401 || status === 403) return 'ai_unavailable';
  return 'upstream_error';
}

const isText = (v) => typeof v === 'string' && v.length > 0;
const textOrNull = (v) => (isText(v) ? v : null);

// Only the documented fields are passed on, whatever else KONECT sends.
function toResult(r) {
  if (!r || !isText(r.passage) || !Number.isFinite(r.score) || !r.source) return null;
  const { articleId, title, category, slug, type } = r.source;
  if (type !== 'article' || !isText(articleId) || !isText(title)) return null;
  return { passage: r.passage, score: r.score, source: { articleId, title, category: textOrNull(category), slug: textOrNull(slug), type } };
}

function toNearest(n) {
  return n && isText(n.articleId) && isText(n.title) ? { articleId: n.articleId, title: n.title } : null;
}

function parseSearchBody(body, limit) {
  if (!body || !['ok', 'no_results'].includes(body.status) || !Array.isArray(body.results)) throw new SearchError('upstream_error');
  const results = body.results.map(toResult).filter(Boolean).slice(0, limit);
  return results.length ? { status: 'ok', results } : { status: 'no_results', results: [], nearest: toNearest(body.nearest) };
}

async function readJson(response) {
  try {
    return await response.json();
  } catch (error) {
    if (error?.name === 'TimeoutError') throw error;
    return null;
  }
}

function createKonectClient({ searchUrl, apiKey, timeoutMs, fetchImpl = fetch }) {
  async function search({ query, limit }) {
    let response;
    let body;
    try {
      response = await fetchImpl(searchUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json', authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ query, limit }),
        redirect: 'error',
        signal: AbortSignal.timeout(timeoutMs),
      });
      body = await readJson(response);
    } catch (error) {
      const code = error?.name === 'TimeoutError' ? 'ai_timeout' : 'ai_unavailable';
      console.warn(`KONECT search failed: ${code}`);
      throw new SearchError(code);
    }
    if (response.status !== 200) {
      const code = errorCodeFor(response.status, body?.code);
      console.warn(`KONECT search failed: ${code} (HTTP ${response.status})`);
      throw new SearchError(code);
    }
    return parseSearchBody(body, limit);
  }

  return { search };
}

module.exports = { createKonectClient, parseSearchBody, errorCodeFor };
