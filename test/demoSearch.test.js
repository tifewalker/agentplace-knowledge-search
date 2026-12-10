// POST /api/demo-search: public search over the synthetic demo articles.
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { createApp } = require('../src/app');
const { DEMO_ARTICLES, DEMO_CORPUS_NOTICE } = require('../src/demoArticles');
const { searchDemoArticles, MIN_SCORE } = require('../src/demoSearch');

const API_KEY = 'ap_test_4f9c2e7a1b8d3c6e5f0a';
const byId = (n) => DEMO_ARTICLES.find((a) => a.articleId === `demo-${String(n).padStart(3, '0')}`);
const topIds = (query, limit = 3) => searchDemoArticles(query, limit).results.map((r) => r.source.articleId);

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

test('corpus: about 35 synthetic KONECT articles, unique and complete, in the expected categories', () => {
  assert.ok(DEMO_ARTICLES.length >= 30 && DEMO_ARTICLES.length <= 40, `${DEMO_ARTICLES.length} articles`);
  assert.match(DEMO_CORPUS_NOTICE, /synthetic/i);
  assert.equal(new Set(DEMO_ARTICLES.map((a) => a.articleId)).size, DEMO_ARTICLES.length, 'unique IDs');
  assert.equal(new Set(DEMO_ARTICLES.map((a) => a.slug)).size, DEMO_ARTICLES.length, 'unique slugs');
  assert.equal(new Set(DEMO_ARTICLES.map((a) => a.title)).size, DEMO_ARTICLES.length, 'unique titles');
  for (const a of DEMO_ARTICLES) {
    assert.match(a.articleId, /^demo-\d{3}$/);
    assert.match(a.slug, /^[a-z0-9-]+$/);
    for (const field of ['title', 'category', 'body']) assert.ok(typeof a[field] === 'string' && a[field].trim(), `${a.articleId} ${field}`);
    assert.ok(Array.isArray(a.keywords) && a.keywords.length > 0, `${a.articleId} keywords`);
    assert.ok(a.body.split(/\s+/).length >= 30, `${a.articleId} has a useful answer`);
  }
  assert.deepEqual([...new Set(DEMO_ARTICLES.map((a) => a.category))].sort(), [
    'AI Assistant', 'Analytics', 'CRM', 'Email Campaigns', 'Help Desk', 'Integrations', 'Invoicing', 'Live Chat',
    'Omnichannel', 'Projects & Tasks', 'Troubleshooting', 'Workflows',
  ]);
});

test('corpus: no contact details, prices or unverified figures', () => {
  for (const a of DEMO_ARTICLES) {
    const text = [a.title, a.body, ...a.keywords].join(' ');
    assert.ok(!/@|https?:\/\/|www\./.test(text), `${a.articleId}: no email address or URL`);
    assert.ok(!/\+?\d[\d\s-]{8,}\d/.test(text), `${a.articleId}: no phone number`);
    assert.ok(!/[$€£₦]\s*\d|\d\s*(naira|usd|ngn|dollars?)\b|\d+\s*%/i.test(text), `${a.articleId}: no prices or percentages`);
    assert.ok(!/\b(iso\s*27001|soc\s*2|gdpr[- ]certified|pci[- ]dss)\b/i.test(text), `${a.articleId}: no certification claims`);
  }
});

test('representative questions from every module find the right article first', () => {
  const cases = [
    // CRM
    ['What is the difference between a lead and a contact?', 1],
    ['Can I upload my customer list from Excel?', 2],
    ['I have the same customer twice, how do I merge them?', 3],
    ['How do I move a deal to the next stage?', 5],
    ['where do I see all past interactions with a customer', 7],
    // Help Desk
    ['how are tickets assigned to agents automatically', 10],
    ['How do I set response time targets for urgent tickets?', 12],
    ['publish an FAQ article to the help center', 13],
    ['how can customers track their tickets', 14],
    // Omnichannel
    ['How do I connect our WhatsApp Business number?', 16],
    ['why can I not send a WhatsApp message after 24 hours', 17],
    ['reply to Instagram DMs', 18],
    ['does TikTok have an inbox', 19],
    ['turn support emails into tickets', 20],
    // Live Chat
    ['add a chat widget to my website', 21],
    ['show a chat popup when a visitor is about to leave', 22],
    ['hand off from the bot to a human agent', 23],
    // AI assistant
    ['How does the AI assistant answer from my knowledge base?', 24],
    ['why is the AI ignoring my article', 25],
    ['turn off AI features', 26],
    ['how does AI lead scoring work', 27],
    // Email campaigns
    ['send a newsletter to my customers', 28],
    ['target a campaign at a segment', 29],
    ['how do people unsubscribe from emails', 30],
    // Workflows, analytics, projects, invoicing, integrations, troubleshooting
    ['automatically create a task when a deal is won', 31],
    ['build a dashboard of ticket metrics', 32],
    ['can I manage projects and tasks', 33],
    ['create an invoice for a customer', 34],
    ['do you have an API or webhooks', 35],
    ['my WhatsApp messages stopped arriving', 36],
    ['I cannot see the Desk module', 36],
  ];
  const misses = cases.filter(([query, n]) => topIds(query)[0] !== byId(n).articleId)
    .map(([query, n]) => `${query} -> ${topIds(query).join(', ') || 'none'} (want ${byId(n).articleId})`);
  assert.deepEqual(misses, []);
});

test('ranking: the specific article outranks related ones, and scores are ordered', () => {
  // Several articles mention SLAs or WhatsApp; the one about the asked detail wins.
  assert.equal(topIds('what happens when an SLA is breached')[0], byId(12).articleId);
  assert.equal(topIds('WhatsApp template approval')[0], byId(17).articleId);
  assert.equal(topIds('connect Termii for SMS')[0], byId(35).articleId);
  assert.equal(topIds('how much does KONECT cost')[0], byId(34).articleId);
  // The right article stays in the top 3 for broader wording.
  assert.ok(topIds('bulk upload leads').includes(byId(2).articleId));
  assert.ok(topIds('escalate overdue tickets').includes(byId(12).articleId));
  for (const query of ['ticket', 'customer', 'whatsapp email', 'AI assistant']) {
    const scores = searchDemoArticles(query, 5).results.map((r) => r.score);
    assert.deepEqual(scores, [...scores].sort((a, b) => b - a), `${query}: ranked by score`);
    assert.ok(scores.every((s) => s >= MIN_SCORE && s <= 1));
  }
});

test('irrelevant questions return no results', async (t) => {
  const { post } = await startService(t);
  for (const query of ['what is the weather in Lagos', 'best jollof rice recipe', 'who won the football match', 'bitcoin price today', 'quantum chromodynamics']) {
    const r = await post({ query });
    assert.equal(r.status, 200);
    assert.equal(r.body.status, 'no_results', query);
    assert.deepEqual(r.body.results, []);
  }
});

test('empty results: nearest is a weak match, or null when nothing matches at all', async (t) => {
  const { post } = await startService(t);
  for (const query of ['quantum chromodynamics', 'the and of']) {
    const r = await post({ query });
    assert.deepEqual(r.body, { status: 'no_results', query, results: [], nearest: null });
  }
  const weak = await post({ query: 'holiday calendar for agents' });
  assert.equal(weak.body.status, 'no_results');
  assert.deepEqual(weak.body.results, []);
  assert.deepEqual(weak.body.nearest, { articleId: byId(10).articleId, title: byId(10).title });
});

test('relevant articles are returned without an API key, in the /api/search shape', async (t) => {
  const { post, konectCalls } = await startService(t);
  const r = await post({ query: '  How do I connect our WhatsApp Business number?  ' });
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-demo-data'), 'synthetic');
  assert.equal(r.body.status, 'ok');
  assert.equal(r.body.query, 'How do I connect our WhatsApp Business number?');
  assert.ok(!('nearest' in r.body));
  const article = byId(16);
  const [top] = r.body.results;
  assert.deepEqual(top.source, { articleId: article.articleId, title: article.title, category: 'Omnichannel', slug: article.slug, type: 'article' });
  assert.equal(top.passage, article.body);
  for (const result of r.body.results) {
    assert.deepEqual(Object.keys(result).sort(), ['passage', 'score', 'source']);
    assert.ok(!('keywords' in result.source));
  }
  assert.equal(konectCalls.length, 0, 'KONECT is never called');
});

test('results are capped by limit, default 3, at most 5', async (t) => {
  const { post } = await startService(t);
  // "ticket" matches more than five articles.
  assert.equal((await post({ query: 'ticket' })).body.results.length, 3);
  assert.equal((await post({ query: 'ticket', limit: 4 })).body.results.length, 4);
  assert.equal((await post({ query: 'ticket', limit: 0 })).body.results.length, 1, 'clamped up to 1');
  const capped = await post({ query: 'ticket', limit: 50 });
  assert.equal(capped.status, 200);
  assert.equal(capped.body.results.length, 5, 'clamped down to 5');
});

test('invalid queries, limits and bodies are rejected with 400', async (t) => {
  const { post } = await startService(t);
  for (const body of [{}, { query: '' }, { query: '   ' }, { query: 42 }, { query: ['ticket'] }, { query: 'x'.repeat(501) },
    { query: 'ticket', limit: '3' }, { query: 'ticket', limit: null }]) {
    const r = await post(body);
    assert.equal(r.status, 400, JSON.stringify(body).slice(0, 60));
    assert.equal(r.body.status, 'error');
    assert.equal(r.body.code, 'invalid_request');
  }
  const badJson = await post(null, { raw: '{"query": "ticket", ' });
  assert.deepEqual(badJson.body, { status: 'error', code: 'invalid_request', message: 'The request body must be valid JSON.' });
  const tooLarge = await post({ query: 'ticket', padding: 'x'.repeat(20000) });
  assert.equal(tooLarge.status, 400);
  assert.equal((await post({ query: 'x'.repeat(500) })).status, 200, 'exactly 500 characters is allowed');
});

test('the demo endpoint does not open the authenticated search', async (t) => {
  const { postTo, konectCalls } = await startService(t);
  const r = await postTo('/api/search', { query: 'ticket' });
  assert.equal(r.status, 401);
  assert.equal(r.body.code, 'unauthorized');
  assert.equal(konectCalls.length, 0);
});

test('demo requests are rate limited at 30 a minute with the standard error shape', async (t) => {
  const { post, postTo } = await startService(t);
  const statuses = [];
  for (let i = 0; i < 31; i += 1) statuses.push((await post({ query: 'ticket' })).status);
  assert.deepEqual(statuses.slice(0, 30), Array(30).fill(200));
  assert.equal(statuses[30], 429);
  const limited = await post({ query: 'ticket' });
  assert.equal(limited.status, 429);
  assert.deepEqual(limited.body, { status: 'error', code: 'rate_limited', message: 'Too many requests. Try again in a minute.' });
  assert.ok(limited.headers.get('ratelimit-limit') || limited.headers.get('ratelimit-policy'));
  const authed = await postTo('/api/search', { query: 'ticket' }, { headers: { authorization: `Bearer ${API_KEY}` } });
  assert.equal(authed.status, 200, 'the authenticated endpoint has its own limit');
});
