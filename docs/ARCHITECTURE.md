# Architecture

## Overview

The solution connects an Agentplace AI agent to an external knowledge-search service.

The service separates demonstration retrieval from authenticated business knowledge retrieval. This allows the assessment agent to demonstrate the integration without requiring access to live KONECT customer data.

## System Architecture

```text
                 Agentplace
                     |
                     |
          KONECT AI Business Agent
                     |
                     | HTTP POST
                     |
          Knowledge Search Service
             (Node.js / Express)
                     |
             +-------+-------+
             |               |
             v               v
       Demo Search      Authenticated Search
       /api/demo-search /api/search
             |               |
             v               v
       Synthetic          KONECT Adapter
       Knowledge              |
       Corpus                 v
                         Existing KONECT
                         Knowledge Retrieval
```

## Request Flow

### Published Assessment Agent

1. A user asks the Agentplace agent a KONECT-related question.
2. The agent calls the external `search_konect_demo_knowledge` tool.
3. The tool sends the query to `POST /api/demo-search`.
4. The service searches its local synthetic knowledge corpus.
5. Relevant results are returned to Agentplace.
6. The agent uses the retrieved information to formulate its response.

When no relevant article is found, the agent is instructed to acknowledge the limitation rather than invent product instructions.

### Authenticated Integration

The separate authenticated path works as follows:

1. Agentplace sends a request to `POST /api/search`.
2. The service validates the Agentplace Bearer token.
3. It forwards the request to the configured KONECT adapter using a separate KONECT credential.
4. The KONECT adapter invokes the existing knowledge retrieval implementation.
5. The service returns the permitted search response to the caller.

This path reuses KONECT's existing retrieval infrastructure instead of maintaining a duplicate production knowledge-search system.

## Security Boundaries

The service applies separate trust boundaries to the two integration paths.

**Demo endpoint**
- Uses synthetic, locally bundled articles.
- Does not access customer records or the KONECT database.
- Applies request validation and rate limiting.

**Authenticated endpoint**
- Requires a Bearer token.
- Uses separate credentials for Agentplace and KONECT.
- Does not forward the Agentplace credential upstream.
- Uses a configured KONECT organization rather than accepting arbitrary organization selection from callers.
- Limits returned fields and handles upstream failures safely.
- Applies request timeouts and rate limiting.

Credentials are supplied through environment variables rather than hardcoded in source files.

## Retrieval Design

The demonstration search uses lightweight keyword-based retrieval. It normalizes query terms, ignores common question words, and ranks matching articles using title, keyword, and content relevance.

The authenticated path delegates retrieval to KONECT's existing knowledge-search implementation, preserving its established retrieval and governance logic.

These are intentionally different implementations for different purposes. The demo endpoint demonstrates the Agentplace integration, while the authenticated endpoint is the intended route for real business knowledge.

## Deployment and Assessment Scope

The standalone search service is deployed on Render.

The published Agentplace agent uses the public synthetic demo endpoint. The authenticated endpoint and KONECT adapter are implemented separately, but the published assessment agent is not connected to live KONECT knowledge.

This distinction is important: the public demonstration can be evaluated without exposing internal business data or credentials.

## Production Improvements

Before using this integration with real customer workloads, I would prioritize:

- Configure and manage Agentplace secrets through a supported server-side secret mechanism.
- Connect the published agent to the authenticated search endpoint.
- Add structured request tracing and monitoring across Agentplace, the search service, and KONECT.
- Evaluate retrieval quality against a separate, representative test dataset.
- Use distributed rate limiting and operational alerting for scaled deployments.
- Add integration tests against the deployed KONECT adapter.

The architecture keeps the Agentplace conversation layer separate from knowledge retrieval, allowing either side to evolve without tightly coupling the two systems.