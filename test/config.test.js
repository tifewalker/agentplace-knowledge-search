const test = require('node:test');
const assert = require('node:assert/strict');
const { loadConfig, DEFAULT_TIMEOUT_MS } = require('../src/config');

const SECRET = 'ap_secret_value_9d8c7b6a';
const valid = {
  AGENTPLACE_API_KEY: SECRET,
  KONECT_SEARCH_URL: 'https://konect.example.test/api/agentplace/search',
  KONECT_API_KEY: 'konect_secret_value_1a2b3c',
};

test('loadConfig: required values, defaults and parsing', () => {
  const config = loadConfig(valid);
  assert.equal(config.port, 3000);
  assert.equal(config.apiKey, SECRET);
  assert.equal(config.trustProxyHops, 0);
  assert.equal(config.konect.searchUrl, valid.KONECT_SEARCH_URL);
  assert.equal(config.konect.timeoutMs, DEFAULT_TIMEOUT_MS);
  assert.ok(Object.isFrozen(config) && Object.isFrozen(config.konect));

  const custom = loadConfig({ ...valid, PORT: '8080', KONECT_TIMEOUT_MS: '2000', TRUST_PROXY_HOPS: '1' });
  assert.equal(custom.port, 8080);
  assert.equal(custom.konect.timeoutMs, 2000);
  assert.equal(custom.trustProxyHops, 1);
});

test('loadConfig: refuses to start without required values, naming variables but never values', () => {
  assert.throws(() => loadConfig({}), /Missing required environment variables: AGENTPLACE_API_KEY, KONECT_SEARCH_URL, KONECT_API_KEY/);
  assert.throws(() => loadConfig({ ...valid, AGENTPLACE_API_KEY: '   ' }), /AGENTPLACE_API_KEY/);

  const failures = [
    { ...valid, KONECT_SEARCH_URL: 'not a url' },
    { ...valid, KONECT_SEARCH_URL: 'ftp://konect.example.test/search' },
    { ...valid, KONECT_TIMEOUT_MS: '0' },
    { ...valid, KONECT_TIMEOUT_MS: 'soon' },
    { ...valid, PORT: '-1' },
    { ...valid, TRUST_PROXY_HOPS: '1.5' },
  ];
  for (const env of failures) {
    assert.throws(() => loadConfig(env), (error) => !error.message.includes(SECRET) && !error.message.includes(valid.KONECT_API_KEY));
  }
});
