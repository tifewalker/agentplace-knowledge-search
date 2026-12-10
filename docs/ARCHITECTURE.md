# Architecture

```
Agentplace agent
   │  POST /api/search            Authorization: Bearer AGENTPLACE_API_KEY
   ▼
Agentplace knowledge search (this service)
   │  POST /api/agentplace/search  Authorization: Bearer KONECT_API_KEY
   ▼
KONECT knowledge search adapter ──▶ KONECT retrieval (existing) ──▶ MongoDB + embedding model
```

```
Agentplace agent (no key available, e.g. the Builder)
   │  POST /api/demo-search       no key
   ▼
Agentplace knowledge search (this service) ──▶ src/demoArticles.js (synthetic, in memory)
```

## Public demo endpoint

`POST /api/demo-search` exists because some agent builders cannot store a
server-side secret, so they cannot call `/api/search`. It is safe to leave
unauthenticated because of what it cannot reach, not because of who calls it:

- It searches only a fixed corpus of 36 synthetic KONECT Worksuite help
  articles bundled in the repository (`src/demoArticles.js`), marked as
  demonstration content. It has no KONECT client, URL or key, and no database
  access.
- Ranking (`src/demoSearch.js`) is in-memory keyword matching: light
  stemming, question words ignored, title > keyword > body, and rarer words
  weighted more (inverse document frequency). Words that appear in no article
  carry the most weight, so off-topic questions fall below the relevance
  threshold and return `no_results`.
- It shares the request validation and the response shape of `/api/search`,
  so a tool built against the demo works against the real endpoint by adding
  the key and changing the path.
- It has its own rate limiter (30 a minute per client), separate from
  `/api/search`'s.
- Responses carry `X-Demo-Data: synthetic`, and article IDs start with `demo-`.

Real knowledge bases are only reachable through `/api/search` with a key.

## Responsibilities

| This service | KONECT adapter |
|---|---|
| Agentplace API key, constant-time comparison | Service key, constant-time comparison |
| Rate limiting (60/min per client) | Its own rate limiting |
| Query and limit validation | The same validation again |
| Forwarding only `query` and `limit` | Binding every search to one configured organization |
| Allowlisting response fields | Daily quota and AI governance |
| Mapping KONECT failures to safe errors | Relevance thresholds, article-only results, removing instruction-like text from passages |

Retrieval, embeddings and relevance stay in KONECT, so there is a single RAG
implementation and no second vector store. Content that is not eligible
(drafts, internal or unapproved articles, other organizations' data) never
leaves KONECT.

## Boundary decisions

- **No runtime dependency on KONECT code.** The only coupling is the HTTP
  contract of `POST /api/agentplace/search`.
- **Two keys.** The caller's key authenticates the caller here and is never
  forwarded. KONECT only trusts this service's key.
- **No tenant selection.** Neither service accepts an organization from the
  request; KONECT's key is bound to one organization in its own configuration.
- **Allowlisted responses.** Only documented fields of `type: "article"`
  results are passed on, so an upstream change cannot leak new fields.
- **Error mapping.** KONECT rejecting this service's key (401/403) is a
  deployment problem and is reported as `503 ai_unavailable`, not as the
  caller's `401`. Unexpected KONECT responses are `502 upstream_error`.
  KONECT's messages are never passed on. Redirects are not followed.
- **Timeouts.** Each call is cut off at `KONECT_TIMEOUT_MS` (default 15 s),
  above KONECT's own 8 s limit for the embedding call.

## Deployment

The two parts are deployed separately. This service can run anywhere with
Node 22.9+ and outbound HTTPS to KONECT. The KONECT adapter is part of the
KONECT API deployment and needs `AGENTPLACE_API_KEY` and `AGENTPLACE_ORG_ID`
set there.
