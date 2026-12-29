# QuoteFlow — Interactive Client Proposals Run on Claude (Zero AI Inside)

QuoteFlow is a B2B SaaS app built for the **Volopay Product & Tech Assignment**: *"Build a business that runs on Claude, with no AI inside it."*

- **Zero AI keys or AI SDKs** anywhere inside this codebase (`openai`, `@anthropic-ai/sdk`, `@google/generative-ai` are completely absent).
- **Your customer's own Claude plan** reads messy emails, call notes, transcripts, or RFP PDFs and calls QuoteFlow's **Model Context Protocol (MCP)** server to draft structured proposals.
- **QuoteFlow does everything Claude can't do after the chat ends**: persistent Postgres storage, full human editing before sending, live shareable approval rooms (`/p/[slug]`), interactive pricing tiers & optional add-ons with deterministic math, view tracking, change-request feedback, and timestamped client acceptance receipts.

## Quick Start (Local)

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`.

Without `DATABASE_URL`, QuoteFlow uses a persistent local JSON store at `.quoteflow-data/store.json` and auto-seeds:
- **Demo login:** `demo@quoteflow.app` / `QuoteFlowDemo!2026`
- **Demo MCP endpoint:** `http://localhost:3000/api/mcp/volopay-demo-quoteflow-2026`
- **Sample live proposal:** `http://localhost:3000/p/acme-redesign-2026`

## Production Deployment (Vercel + Neon Postgres)

1. Push this repo to GitHub and import it into **Vercel**.
2. In Vercel Storage / Marketplace, attach a free **Neon Postgres** (or Supabase Postgres) database so `DATABASE_URL` is populated automatically.
3. Set `AUTH_SECRET` to a random 32+ character string (and optionally `DEMO_USER_EMAIL`, `DEMO_USER_PASSWORD`, `DEMO_MCP_TOKEN`, `NEXT_PUBLIC_APP_URL`).
4. Deploy! Database tables and demo seed data initialize automatically on first request — no manual migrations required.

## MCP Tools Exposed (`/api/mcp/[token]` & `/api/mcp`)

Transport: **Stateless Streamable HTTP** via `@modelcontextprotocol/sdk` (`WebStandardStreamableHTTPServerTransport`).

1. `list_proposals` — list proposals with optional status filter
2. `get_proposal` — retrieve full proposal details and client activity
3. `create_proposal` — create a new interactive proposal with tiers, add-ons, timeline, and terms
4. `update_proposal` — edit any proposal field or pricing tier
5. `publish_proposal` — publish live or revert to draft
6. `get_proposal_activity` — check view count, acceptance receipt, or change-request notes

See `/connect` inside the running app for copy-paste Claude.ai Custom Connector and Claude Desktop setup instructions.
