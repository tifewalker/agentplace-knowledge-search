// POST /api/search end to end: real HTTP into the service, and a mock KONECT
// adapter behind it that records what it receives.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { createApp } = require('../src/app');
const { createKonectClient } = require('../src/konectClient');

const API_KEY = 'ap_test_4f9c2e7a1b8d3c6e5f0a';
const KONECT_KEY = 'konect_test_9e8d7c6b5a4f3e2d';
const OTHER_ORG = '000000000000000000000bad';

const listen = async (server) => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return `http://127.0.0.1:${server.address().port}`;
};
const close = async (server) => {
  server.closeAllConnections?.();
  await new Promise((r) => server.close(r));
};

const konect = { requests: [], handler: null };
konect.server = http.createServer((req, res) => {
  let raw = '';
  req.on('data', (c) => { raw += c; });
  req.on('end', () => {
    konect.requests.push({ method: req.method, path: req.url, headers: req.headers, body: raw ? JSON.parse(raw) : null });
    konect.handler(req, res);
  });
});
const reply = (status, body) => (req, res) => {
  res.writeHead(status, { 'content-type': 'application/json' });
  res.end(typeof body === 'string' ? body : JSON.stringify(body));
};

const result = (id, score, overrides = {}) => ({
  passage: `Passage from article ${id}.`, score,
  source: { articleId: id, title: `Article ${id}`, category: 'Help', slug: `article-${id}`, type: 'article' },
  ...overrides,
});

let konectUrl;
test.before(async () => { konectUrl = await listen(konect.server); });
test.after(() => close(konect.server));
test.beforeEach(() => {
  konect.requests = [];
  konect.handler = reply(200, { status: 'ok', query: 'q', results: [result('a1', 0.9)] });
});

// A fresh service (and so a fresh rate limiter) per test.
async function startService(t, { searchUrl = `${konectUrl}/api/agentplace/search`, timeoutMs = 2000, konectClient } = {}) {
  for (const m of ['warn', 'error']) t.mock.method(console, m, () => {});
  const config = { apiKey: API_KEY, trustProxyHops: 0, konect: { searchUrl, apiKey: KONECT_KEY, timeoutMs } };
  const server = http.createServer(createApp({ config, konectClient: konectClient || createKonectClient(config.konect) }));
  const url = await listen(server);
  t.after(() => close(server));
  return async (body, { key = API_KEY, headers = {}, raw } = {}) => {
    const r = await fetch(`${url}/api/search`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(key ? { authorization: `Bearer ${key}` } : {}), ...headers },
      body: raw ?? JSON.stringify(body),
    });
    const text = await r.text();
    return { status: r.status, body: JSON.parse(text), text };
  };
}

test('missing, malformed and wrong API keys are refused before KONECT is called', async (t) => {
  const post = await startService(t);
  const attempts = [
    post({ query: 'refunds' }, { key: null }),
    post({ query: 'refunds' }, { key: 'wrong-key' }),
    post({ query: 'refunds' }, { key: KONECT_KEY }),
    post({ query: 'refunds' }, { key: null, headers: { authorization: `Basic ${API_KEY}` } }),
    post({ query: 'refunds' }, { key: null, headers: { authorization: API_KEY } }),
    post({ query: 'refunds' }, { key: null, headers: { 'x-api-key': API_KEY } }),
  ];
  for (const r of await Promise.all(attempts)) {
    assert.equal(r.status, 401);
    assert.deepEqual(r.body, { status: 'error', code: 'unauthorized', message: 'A valid API key is required.' });
  }
  assert.equal(konect.requests.length, 0);
});

test('invalid queries, limits and bodies are rejected with 400', async (t) => {
  const post = await startService(t);
  for (const body of [{}, { query: '' }, { query: '   ' }, { query: 42 }, { query: ['refunds'] }, { query: 'x'.repeat(501) },
    { query: 'refunds', limit: '3' }, { query: 'refunds', limit: null }]) {
    const r = await post(body);
    assert.equal(r.status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(r.body.code, 'invalid_request');
  }
  const badJson = await post(null, { raw: '{"query": "refunds", ' });
  assert.deepEqual(badJson.body, { status: 'error', code: 'invalid_request', message: 'The request body must be valid JSON.' });
  const tooLarge = await post({ query: 'refunds', padding: 'x'.repeat(20000) });
  assert.equal(tooLarge.status, 400);
  assert.equal(konect.requests.length, 0);

  const atLimit = await post({ query: 'x'.repeat(500) });
  assert.equal(atLimit.status, 200, 'exactly 500 characters is allowed');
});

test('only the query and limit reach KONECT, with the service key, never the caller\'s key or org fields', async (t) => {
  const post = await startService(t);
  const r = await post({ query: '  How do refunds work?  ', orgId: OTHER_ORG, tenantId: OTHER_ORG }, { headers: { 'x-tenant-id': OTHER_ORG } });
  assert.equal(r.status, 200);
  const [sent] = konect.requests;
  assert.equal(sent.method, 'POST');
  assert.equal(sent.path, '/api/agentplace/search');
  assert.equal(sent.headers.authorization, `Bearer ${KONECT_KEY}`);
  assert.equal(sent.headers['x-tenant-id'], undefined);
  assert.deepEqual(sent.body, { query: 'How do refunds work?', limit: 3 });
  assert.ok(!JSON.stringify(sent).includes(API_KEY), 'the caller\'s key is never forwarded');
});

test('limits are clamped to 1-5 before forwarding', async (t) => {
  const post = await startService(t);
  for (const [limit, expected] of [[undefined, 3], [2.7, 2], [0, 1], [-4, 1], [50, 5]]) {
    konect.requests = [];
    await post(limit === undefined ? { query: 'billing' } : { query: 'billing', limit });
    assert.equal(konect.requests[0].body.limit, expected, `limit ${limit}`);
  }
});

test('only documented fields of article results are returned, at most `limit` of them', async (t) => {
  const post = await startService(t);
  konect.handler = reply(200, {
    status: 'ok',
    query: 'billing',
    model: 'example-embed-model',
    results: [
      { ...result('a1', 0.95), embedding: [0.1, 0.2], orgId: OTHER_ORG, source: { ...result('a1', 0).source, internalNotes: 'staff only' } },
      result('profile', 0.94, { source: { articleId: 'profile', title: 'Business profile', type: 'profile' } }),
      result('bad-score', 0.93, { score: 'high' }),
      result('no-passage', 0.92, { passage: '' }),
      result('a2', 0.9, { source: { articleId: 'a2', title: 'Article a2', type: 'article' } }),
      result('a3', 0.85),
    ],
  });
  const r = await post({ query: 'billing', limit: 2 });
  assert.deepEqual(r.body, {
    status: 'ok',
    query: 'billing',
    results: [
      { passage: 'Passage from article a1.', score: 0.95, source: { articleId: 'a1', title: 'Article a1', category: 'Help', slug: 'article-a1', type: 'article' } },
      { passage: 'Passage from article a2.', score: 0.9, source: { articleId: 'a2', title: 'Article a2', category: null, slug: null, type: 'article' } },
    ],
  });
  assert.ok(!/embedding|example-embed|staff only|Business profile/.test(r.text));
});

test('no relevant results: nearest article metadata is passed on only when valid', async (t) => {
  const post = await startService(t);
  konect.handler = reply(200, { status: 'no_results', results: [], nearest: { articleId: 'near', title: 'Delivery zones', score: 0.5, slug: 'x' } });
  assert.deepEqual((await post({ query: 'delivery times' })).body,
    { status: 'no_results', query: 'delivery times', results: [], nearest: { articleId: 'near', title: 'Delivery zones' } });

  konect.handler = reply(200, { status: 'no_results', results: [], nearest: { articleId: 42 } });
  assert.deepEqual((await post({ query: 'delivery times' })).body, { status: 'no_results', query: 'delivery times', results: [], nearest: null });

  konect.handler = reply(200, { status: 'no_results', results: [], nearest: null });
  assert.deepEqual((await post({ query: 'delivery times' })).body, { status: 'no_results', query: 'delivery times', results: [], nearest: null });

  konect.handler = reply(200, { status: 'ok', results: [result('profile', 0.9, { source: { articleId: 'p', title: 'Profile', type: 'profile' } })] });
  assert.deepEqual((await post({ query: 'delivery times' })).body, { status: 'no_results', query: 'delivery times', results: [], nearest: null },
    'nothing usable left after filtering');
});

test('KONECT errors map to safe status codes, without passing on KONECT\'s messages', async (t) => {
  const post = await startService(t);
  const leak = 'internal detail: OLLAMA host 10.0.0.5 refused';
  const cases = [
    [503, { code: 'ai_disabled' }, 503, 'ai_disabled'],
    [503, { code: 'ai_unavailable' }, 503, 'ai_unavailable'],
    [429, { code: 'quota_exceeded' }, 429, 'quota_exceeded'],
    [429, { code: 'rate_limited' }, 429, 'rate_limited'],
    [504, { code: 'ai_timeout' }, 504, 'ai_timeout'],
    [401, { code: 'unauthorized' }, 503, 'ai_unavailable'],
    [403, '<html>Forbidden</html>', 503, 'ai_unavailable'],
    [400, { code: 'invalid_request' }, 502, 'upstream_error'],
    [500, { code: 'internal_error' }, 502, 'upstream_error'],
    [404, '<html>Not found</html>', 502, 'upstream_error'],
    [200, 'not json', 502, 'upstream_error'],
    [200, { status: 'ok' }, 502, 'upstream_error'],
    [200, { status: 'surprise', results: [] }, 502, 'upstream_error'],
  ];
  for (const [upstreamStatus, upstreamBody, status, code] of cases) {
    konect.handler = reply(upstreamStatus, typeof upstreamBody === 'string' ? upstreamBody : { status: 'error', message: leak, ...upstreamBody });
    const r = await post({ query: 'refunds' });
    assert.equal(r.status, status, `KONECT ${upstreamStatus} ${JSON.stringify(upstreamBody)}`);
    assert.equal(r.body.status, 'error');
    assert.equal(r.body.code, code);
    assert.ok(!r.text.includes('OLLAMA') && !r.text.includes('10.0.0.5') && !r.text.includes('html'));
  }
});

test('a slow KONECT is a 504 and an unreachable one a 503', async (t) => {
  const slow = await startService(t, { timeoutMs: 100 });
  konect.handler = (req, res) => setTimeout(() => reply(200, { status: 'ok', results: [] })(req, res), 400);
  const timedOut = await slow({ query: 'refunds' });
  assert.equal(timedOut.status, 504);
  assert.equal(timedOut.body.code, 'ai_timeout');

  const unused = http.createServer();
  const deadUrl = await listen(unused);
  await close(unused);
  const unreachable = await startService(t, { searchUrl: `${deadUrl}/api/agentplace/search` });
  const r = await unreachable({ query: 'refunds' });
  assert.equal(r.status, 503);
  assert.equal(r.body.code, 'ai_unavailable');
});

test('a redirect from KONECT is not followed', async (t) => {
  const post = await startService(t);
  konect.handler = (req, res) => { res.writeHead(302, { location: 'http://127.0.0.1:1/elsewhere' }); res.end(); };
  const r = await post({ query: 'refunds' });
  assert.equal(r.status, 503);
  assert.equal(konect.requests.length, 1);
});

test('unexpected errors return a generic 500 and log no details', async (t) => {
  const secret = 'mongodb+srv://admin:hunter2@cluster0.example.net/konect';
  const post = await startService(t, { konectClient: { search: async () => { throw new Error(`connection failed: ${secret}`); } } });
  const r = await post({ query: 'refunds' });
  assert.equal(r.status, 500);
  assert.deepEqual(r.body, { status: 'error', code: 'internal_error', message: 'Knowledge search failed. Try again later.' });
  const logged = console.error.mock.calls.map((c) => c.arguments.join(' ')).join('\n');
  assert.ok(!logged.includes('hunter2') && !logged.includes('mongodb'), 'the error message is not logged');
});

test('requests are rate limited with the same error shape, even with a wrong key', async (t) => {
  const post = await startService(t);
  let limited = null;
  for (let i = 0; i < 80 && !limited; i += 1) {
    const r = await post({ query: 'refunds' }, { key: 'wrong-key' });
    if (r.status === 429) limited = r;
  }
  assert.ok(limited, 'a burst is limited');
  assert.deepEqual(limited.body, { status: 'error', code: 'rate_limited', message: 'Too many requests. Try again in a minute.' });
  assert.equal(konect.requests.length, 0);
});

test('health needs no key and does not call KONECT; unknown routes are 404', async (t) => {
  const app = createApp({ config: { apiKey: API_KEY, trustProxyHops: 0 }, konectClient: { search: async () => assert.fail('not called') } });
  const server = http.createServer(app);
  const url = await listen(server);
  t.after(() => close(server));
  const health = await fetch(`${url}/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'ok' });
  const missing = await fetch(`${url}/api/agentplace/search`, { method: 'POST' });
  assert.equal(missing.status, 404);
  assert.equal(konect.requests.length, 0);
});
