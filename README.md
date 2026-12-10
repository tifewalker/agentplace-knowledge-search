# Agentplace knowledge search

A small HTTP service that lets an Agentplace agent search a company knowledge
base and get back a few relevant passages with their sources. It does not
generate answers; the agent decides what to do with the passages.

Retrieval is delegated to an existing system, KONECT, through one
authenticated HTTP call. This service owns the public API: authentication,
validation, rate limiting, response shaping and error mapping. See
[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Requirements

- Node.js 22.9 or later
- A KONECT deployment with the knowledge search adapter
  (`POST /api/agentplace/search`) enabled, and its service key

## Setup

```bash
npm install
cp .env.example .env   # then fill in the values
npm start
```

| Variable | Required | Purpose |
|---|---|---|
| `AGENTPLACE_API_KEY` | yes | Key Agentplace sends as `Authorization: Bearer <key>` |
| `KONECT_SEARCH_URL` | yes | Full URL of KONECT's `POST /api/agentplace/search` |
| `KONECT_API_KEY` | yes | Key this service sends to KONECT (KONECT's `AGENTPLACE_API_KEY`) |
| `KONECT_TIMEOUT_MS` | no | Wait for KONECT before answering 504 (default 15000) |
| `PORT` | no | Listen port (default 3000) |
| `TRUST_PROXY_HOPS` | no | Proxies in front of the service, for per-client rate limiting (default 0) |

The service refuses to start if a required variable is missing or invalid.
Use two different keys: the Agentplace key is never forwarded to KONECT.

## API

### `POST /api/search`

```http
POST /api/search
Authorization: Bearer <AGENTPLACE_API_KEY>
Content-Type: application/json

{ "query": "How do I track my order?", "limit": 3 }
```

- `query`: required, non-empty string, at most 500 characters.
- `limit`: optional number, default 3, clamped to 1-5.

Relevant passages (`200`):

```json
{
  "status": "ok",
  "query": "How do I track my order?",
  "results": [
    {
      "passage": "Open Orders, choose the order and select Track to see its delivery status.",
      "score": 0.712,
      "source": {
        "articleId": "6aa0f1c2e4b0a1d2c3e4f5a6",
        "title": "How do I track my order?",
        "category": "Billing",
        "slug": "how-do-i-track-my-order",
        "type": "article"
      }
    }
  ]
}
```

`score` is a relevance score used for ranking (vector similarity plus a small
keyword bonus, computed by KONECT). It is not a probability.

No relevant passages (`200`). `nearest` names an article that came close to
the relevance threshold, or is `null`:

```json
{ "status": "no_results", "query": "Do you ship to Ghana?", "results": [], "nearest": { "articleId": "6aa0f1c2e4b0a1d2c3e4f5a7", "title": "Delivery zones" } }
```

Errors:

```json
{ "status": "error", "code": "ai_timeout", "message": "Knowledge search took too long to respond. Try again." }
```

| Status | `code` | When |
|---|---|---|
| 400 | `invalid_request` | Bad `query`, `limit` or JSON body |
| 401 | `unauthorized` | Missing or wrong API key |
| 429 | `rate_limited` | More than 60 requests a minute from one client, or KONECT's own limit |
| 429 | `quota_exceeded` | The knowledge base's daily search quota is used up |
| 502 | `upstream_error` | KONECT answered with something unexpected |
| 503 | `ai_disabled` | Search is switched off for the knowledge base |
| 503 | `ai_unavailable` | KONECT or its AI host is unreachable, or refused this service's key |
| 504 | `ai_timeout` | No answer within `KONECT_TIMEOUT_MS`; safe to retry once |
| 500 | `internal_error` | Anything else; no details are returned or logged |

### `GET /health`

Returns `{ "status": "ok" }` without authentication. It does not call KONECT.

## Tests

```bash
npm test
```

The tests start the service and a mock KONECT adapter on local ports. They
need no network access, database or AI host.

## Limitations

- Results depend on KONECT: only articles that KONECT has published,
  approved for AI and indexed are searchable.
- The rate limit is in memory, per process.
- The first search after KONECT's embedding model has been idle can take
  several seconds or time out (`504`).
