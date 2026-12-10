# Agentplace Knowledge Search

An external knowledge-search API built to connect an Agentplace AI agent to business knowledge and provide source-grounded answers.

This project was developed as part of the Agentplace Full-Stack Engineer practical assessment, using KONECT Worksuite as the example business platform.

## Live Demonstration

- **Published Agent:** https://1k1gkvxcczpi.run.agentplace.io
- **Search API:** https://agentplace-knowledge-search.onrender.com/
- **GitHub Repository:** https://github.com/tifewalker/agentplace-knowledge-search

## What I Built

I developed a standalone Node.js and Express service that allows an Agentplace agent to retrieve relevant knowledge articles through an external HTTP API.

The agent, named **KONECT AI Business Operations Agent**, uses retrieved articles to answer product questions, identify its sources, and acknowledge when information is unavailable rather than inventing answers.

The search service handles retrieval and response formatting. Agentplace handles conversational responses.

## Architecture

The integration has two search endpoints:

**1. Demo endpoint: `POST /api/demo-search`**

Used by the published assessment agent.

- Searches 36 synthetic KONECT Worksuite help articles.
- Does not require an API key.
- Uses local keyword-based retrieval.
- Does not access KONECT databases or customer data.

The synthetic corpus was created and checked against KONECT product implementation. It is demonstration content, not official customer documentation.

**2. Authenticated endpoint: `POST /api/search`**

Designed for authenticated knowledge retrieval.

- Requires an Agentplace Bearer API key.
- Forwards search requests to KONECT's authenticated adapter.
- Uses a separate service credential for KONECT.
- Delegates retrieval to KONECT's existing knowledge-search implementation.

The published assessment agent currently uses the demo endpoint. The authenticated endpoint represents the separate production integration path.

## Technology

- Node.js 22.9+
- Express
- REST APIs and JSON
- Bearer token authentication
- Request validation and rate limiting
- Keyword-based demo retrieval
- Existing KONECT knowledge retrieval for the authenticated integration
- Render deployment
- Node.js test runner

## Running Locally

Requirements: Node.js 22.9 or later and npm.

```bash
git clone https://github.com/tifewalker/agentplace-knowledge-search.git

cd agentplace-knowledge-search

npm install
```

Create your environment file:

```bash
cp .env.example .env
```

Configure the required variables:

| Variable | Purpose |
|---|---|
| `AGENTPLACE_API_KEY` | Authenticates Agentplace requests |
| `KONECT_SEARCH_URL` | KONECT search adapter URL |
| `KONECT_API_KEY` | Authenticates requests to KONECT |

Optional configuration:

- `KONECT_TIMEOUT_MS`: Upstream timeout, default 15000 ms.
- `PORT`: Service port, default 3000.
- `TRUST_PROXY_HOPS`: Trusted proxy count, default 0.

Start the service:

```bash
npm start
```

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Service health check |
| POST | `/api/demo-search` | Public synthetic knowledge search |
| POST | `/api/search` | Authenticated KONECT knowledge search |

Search requests accept a `query` and an optional `limit` between 1 and 5.

## Testing

Run the test suite:

```bash
npm test
```

The tests cover:

- Knowledge corpus and category coverage.
- Search relevance and result ranking.
- Unsupported and unrelated queries.
- Request validation and result limits.
- Rate limiting.
- Synthetic data isolation.
- Authentication and upstream response handling.

The expanded demo corpus passed all 27 tests before deployment.

## Engineering Considerations

The implementation separates public demonstration data from authenticated business knowledge.

Other important decisions include:

- Separate credentials for Agentplace and KONECT.
- No caller-controlled organization selection.
- Response field allowlisting.
- Safe upstream error handling.
- Request timeouts and rate limiting.
- Reuse of KONECT's existing retrieval system instead of creating a second production RAG implementation.

The demo endpoint uses lightweight keyword matching. The authenticated integration delegates retrieval to KONECT, where the existing knowledge retrieval and embedding infrastructure is maintained.

## Limitations

The published assessment uses synthetic demonstration articles rather than a live customer knowledge base.

The demo retrieval engine is keyword-based and is not equivalent to semantic vector retrieval. The authenticated integration requires valid server-side credentials and a reachable KONECT adapter.

For production use, additional monitoring, distributed rate limiting, retrieval evaluation, and secure Agentplace secret configuration would be appropriate.

---

**Assessment objective:** Demonstrate external API integration, knowledge retrieval, source-grounded AI responses, secure service boundaries, and practical engineering decisions.