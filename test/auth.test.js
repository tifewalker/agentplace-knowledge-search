const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const { apiKeyMatches, bearerToken } = require('../src/auth');

const KEY = 'ap_test_4f9c2e7a1b8d3c6e5f0a';

test('apiKeyMatches: constant-time comparison, safe for any input', (t) => {
  const spy = t.mock.method(crypto, 'timingSafeEqual');
  assert.equal(apiKeyMatches(KEY, KEY), true);
  assert.equal(apiKeyMatches(`${KEY}x`, KEY), false, 'longer key');
  assert.equal(apiKeyMatches(KEY.slice(0, -1), KEY), false, 'shorter key');
  assert.equal(apiKeyMatches(`${KEY.slice(0, -1)}X`, KEY), false, 'same length, last character differs');
  assert.equal(apiKeyMatches('x'.repeat(5000), KEY), false, 'very long input');
  for (const call of spy.mock.calls) {
    assert.equal(call.arguments[0].length, call.arguments[1].length, 'buffers of different lengths never reach timingSafeEqual');
  }
  assert.equal(spy.mock.callCount(), 5);

  for (const bad of ['', null, undefined, 42, {}, [KEY]]) assert.equal(apiKeyMatches(bad, KEY), false, `rejects ${JSON.stringify(bad)}`);
  for (const unset of ['', null, undefined]) {
    assert.equal(apiKeyMatches('', unset), false, 'no configured key: nothing matches, not even an empty key');
    assert.equal(apiKeyMatches(KEY, unset), false);
  }
});

test('bearerToken: only a well-formed Bearer header yields a token', () => {
  const req = (authorization) => ({ get: (name) => (name.toLowerCase() === 'authorization' ? authorization : undefined) });
  assert.equal(bearerToken(req(`Bearer ${KEY}`)), KEY);
  assert.equal(bearerToken(req(`bearer ${KEY}`)), KEY);
  for (const bad of [undefined, '', 'Bearer', 'Bearer ', `Basic ${KEY}`, KEY, `Bearer ${KEY} extra`]) {
    assert.equal(bearerToken(req(bad)), null, `rejects ${JSON.stringify(bad)}`);
  }
});
