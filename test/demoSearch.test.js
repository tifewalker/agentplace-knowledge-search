// POST /api/demo-search: public search over the synthetic demo articles.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { createApp } = require('../src/app');
const { DEMO_ARTICLES } = require('../src/demoArticles');
const { MIN_SCORE } = require('../src/demoSearch');

const API_KEY = 'ap_test_4f9c2e7a1b8d3c6e5f0a';

// A fresh service (and so fresh rate limiters) per test. The KONECT client
// records any call, so a test can prove the demo never reaches it.
async function startService(t) {
  for (const m of ['warn', 'error']) t.mock.method(console, m, () => {});
  const konectCalls = [];
  const konectClient = { search: async (args) => { konectCalls.push(args); return { status: 'ok', results: [] }; } };
  const config = { apiKey: API_KEY, trustProxyHops: 0, konect: { searchUrl: 'http://127.0.0.1:9/unused', apiKey: 'unused', timeoutMs: 1000 } };
  const server = http.createServer(createApp({ config, konectClient }));
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    server.closeAllConnections?.();
    await new Promise((r) => server.close(r));
  });
  const post = async (path, body, { headers = {}, raw } = {}) => {
    const r = await fetch(`${url}${path}`, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: raw ?? JSON.stringify(body) });
    return { status: r.status, headers: r.headers, body: JSON.parse(await r.text()) };
  };
  return { post: (body, options) => post('/api/demo-search', body, options), postTo: post, konectCalls };
}

test('relevant synthetic articles are returned without an API key, in the /api/search shape', async (t) => {
  const { post, konectCalls } = await startService(t);
  const r = await post({ query: '  How do I track my order?  ' });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-demo-data'), 'synthetic');
  assert.equal(r.body.status, 'ok');
  assert.equal(r.body.query, 'How do I track my order?');
  assert.ok(!('nearest' in r.body));
  const [top] = r.body.results;
  const article = DEMO_ARTICLES.find((a) => a.articleId === 'demo-001');
  assert.deepEqual(top, {
    passage: article.body,
    score: 1,
    source: { articleId: 'demo-001', title: article.title, category: 'Orders', slug: 'track-my-order', type: 'article' },
  });
  for (const result of r.body.results) {
    assert.deepEqual(Object.keys(result).sort(), ['passage', 'score', 'source']);
    assert.ok(result.score >= MIN_SCORE && result.score <= 1);
  }
  const scores = r.body.results.map((x) => x.score);
  assert.deepEqual(scores, [...scores].sort((a, b) => b - a), 'ranked by score');
  assert.equal(konectCalls.length, 0, 'KONECT is never called');
});

test('results are capped by limit, default 3, at most 5', async (t) => {
  const { post } = await startService(t);
  // "within" is in five articles.
  assert.equal((await post({ query: 'within' })).body.results.length, 3);
  assert.equal((await post({ query: 'within', limit: 4 })).body.results.length, 4);
  assert.equal((await post({ query: 'within', limit: 0 })).body.results.length, 1, 'clamped up to 1');
  const capped = await post({ query: 'within', limit: 50 });
  assert.equal(capped.status, 200);
  assert.equal(capped.body.results.length, 5, 'clamped down to 5');
});

test('no relevant articles: no_results, with the nearest weak match or null', async (t) => {
  const { post } = await startService(t);
  for (const query of ['quantum chromodynamics', 'do you ship to Ghana', 'the and of']) {
    const r = await post({ query });
    assert.equal(r.status, 200);
    assert.deepEqual(r.body, { status: 'no_results', query, results: [], nearest: null });
  }
  const weak = await post({ query: 'Can I get my money back?' });
  assert.deepEqual(weak.body, { status: 'no_results', query: 'Can I get my money back?', results: [], nearest: { articleId: 'demo-002', title: 'Refund policy' } });
});

test('invalid queries, limits and bodies are rejected with 400', async (t) => {
  const { post } = await startService(t);
  for (const body of [{}, { query: '' }, { query: '   ' }, { query: 42 }, { query: ['refund'] }, { query: 'x'.repeat(501) },
    { query: 'refund', limit: '3' }, { query: 'refund', limit: null }]) {
    const r = await post(body);
    assert.equal(r.status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(r.body.status, 'error');
    assert.equal(r.body.code, 'invalid_request');
  }
  const badJson = await post(null, { raw: '{"query": "refund", ' });
  assert.deepEqual(badJson.body, { status: 'error', code: 'invalid_request', message: 'The request body must be valid JSON.' });
  const tooLarge = await post({ query: 'refund', padding: 'x'.repeat(20000) });
  assert.equal(tooLarge.status, 400);
  assert.equal((await post({ query: 'x'.repeat(500) })).status, 200, 'exactly 500 characters is allowed');
});

test('the demo endpoint does not open the authenticated search', async (t) => {
  const { postTo, konectCalls } = await startService(t);
  const r = await postTo('/api/search', { query: 'refund' });
  assert.equal(r.status, 401);
  assert.equal(r.body.code, 'unauthorized');
  assert.equal(konectCalls.length, 0);
});

test('demo articles are synthetic and contain no contact details', () => {
  assert.ok(DEMO_ARTICLES.length > 0 && DEMO_ARTICLES.length <= 20);
  for (const article of DEMO_ARTICLES) {
    assert.match(article.articleId, /^demo-\d{3}$/);
    const text = Object.values(article).join(' ');
    assert.ok(!/@|https?:\/\/|\+?\d[\d\s-]{8,}\d/.test(text), `${article.articleId} has no email, URL or phone number`);
  }
});

test('demo requests are rate limited at 30 a minute with the standard error shape', async (t) => {
  const { post, postTo } = await startService(t);
  const statuses = [];
  for (let i = 0; i < 31; i += 1) statuses.push((await post({ query: 'refund' })).status);
  assert.deepEqual(statuses.slice(0, 30), Array(30).fill(200));
  assert.equal(statuses[30], 429);
  const limited = await post({ query: 'refund' });
  assert.equal(limited.status, 429);
  assert.deepEqual(limited.body, { status: 'error', code: 'rate_limited', message: 'Too many requests. Try again in a minute.' });
  assert.ok(limited.headers.get('ratelimit-limit') || limited.headers.get('ratelimit-policy'));
  const authed = await postTo('/api/search', { query: 'refund' }, { headers: { authorization: `Bearer ${API_KEY}` } });
  assert.equal(authed.status, 200, 'the authenticated endpoint has its own limit');
});
