const REQUIRED = ['AGENTPLACE_API_KEY', 'KONECT_SEARCH_URL', 'KONECT_API_KEY'];
const DEFAULT_PORT = 3000;
const DEFAULT_TIMEOUT_MS = 15000;

const value = (env, name) => String(env[name] || '').trim();

function positiveInt(env, name, fallback, { allowZero = false } = {}) {
  const raw = value(env, name);
  if (!raw) return fallback;
  const n = Number(raw);
  if (!Number.isInteger(n) || n < (allowZero ? 0 : 1)) throw new Error(`${name} must be a ${allowZero ? 'non-negative' : 'positive'} whole number`);
  return n;
}

function httpUrl(env, name) {
  let url;
  try {
    url = new URL(value(env, name));
  } catch {
    throw new Error(`${name} must be a valid URL`);
  }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error(`${name} must be an http(s) URL`);
  return url.toString();
}

// Errors name the variable, never its value.
function loadConfig(env = process.env) {
  const missing = REQUIRED.filter((name) => !value(env, name));
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  return Object.freeze({
    port: positiveInt(env, 'PORT', DEFAULT_PORT),
    apiKey: value(env, 'AGENTPLACE_API_KEY'),
    trustProxyHops: positiveInt(env, 'TRUST_PROXY_HOPS', 0, { allowZero: true }),
    konect: Object.freeze({
      searchUrl: httpUrl(env, 'KONECT_SEARCH_URL'),
      apiKey: value(env, 'KONECT_API_KEY'),
      timeoutMs: positiveInt(env, 'KONECT_TIMEOUT_MS', DEFAULT_TIMEOUT_MS),
    }),
  });
}

module.exports = { loadConfig, DEFAULT_TIMEOUT_MS };
