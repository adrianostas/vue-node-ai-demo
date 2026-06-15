# Job Insight Extractor

A small full-stack demo: paste a job description, and a Node backend calls
**Claude** to return **structured, schema-validated** data, streamed back to a
**Vue 3** frontend over **Server-Sent Events**.

Built as a focused showcase of an AI-native, all-ESM full-stack workflow.

## Stack

- **Frontend:** Vue 3 (Composition API) + TypeScript, Vite
- **Backend:** Node.js (ESM) + Express, run with `tsx`
- **LLM:** Anthropic Claude via `@anthropic-ai/sdk`
- **Validation:** Zod — one schema is the single source of truth for the
  prompt shape, runtime validation, and the TypeScript type (`z.infer`)
- **Transport:** Server-Sent Events (status + result streamed over one
  long-lived connection)
- **Tests:** Vitest

## How it works

```
Vue page ──POST {text}──▶ Node server ──▶ Claude
                              │              │
                              │         raw JSON string
                              │              ▼
                              │      JSON.parse + Zod validate  ◀── fail loud
                              │              │
                              ◀── SSE events (status / result / error) ──
```

- The **request** is validated (`analyzeRequestSchema`) before any LLM call.
- Claude's output is **parsed and validated** against `jobInsightSchema`.
- **Fail-loud:** malformed JSON or wrong-shape data throws (logged with the raw
  output) — never a silent fallback or fabricated placeholder.
- Progress + result are pushed to the client as **SSE events**.

## Running it

```bash
# Backend
cd server
cp .env.example .env        # then add your ANTHROPIC_API_KEY
npm install
npm run dev                 # http://localhost:3001
#   or, no key needed, canned output for a quick look:
npm run dev:mock

# Frontend (separate terminal)
cd client
npm install
npm run dev                 # http://localhost:5173
```

> The `ANTHROPIC_API_KEY` is a pay-as-you-go **API** key (console.anthropic.com),
> separate from a Claude Max subscription. It lives only in `.env`, which is
> gitignored — no secret is ever committed.

```bash
cd server && npm test       # schema validation tests
```

## How I used AI to build this

Claude Code was my pair programmer throughout. I drove the design decisions —
using the Zod schema as the single source of truth for the data contract, a
fail-loud validation strategy (log the raw output, return a clean message), and
SSE-over-POST because `EventSource` can't send a request body — and used Claude
Code to scaffold boilerplate, explain trade-offs (`ref` vs `reactive`, ESM vs
CommonJS module resolution), and move quickly.

I review its output critically rather than accepting it wholesale: for example,
I caught a missing loading-state toggle and tightened where validation errors
surface to the client. I trust it for scaffolding and exploration, and keep it
on a short leash for architecture and anything security-sensitive.
