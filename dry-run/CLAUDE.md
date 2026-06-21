# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this app does

A Next.js 14 (App Router) "Job Readiness Platform" with two coupled features:

1. **Skill gap analysis** — `app/page.js` posts resume + JD text to `/api/gap-analysis`, which calls Claude and stores a `gap_reports` row. The result page lets the user build a learning plan from the report's `missingSkills` / `partialSkills`.
2. **Voice-based mock interviews** — `/interview/setup` posts role + interview-type + difficulty (and optional `reportId`) to `/api/interview-questions`, which calls Claude, weighting ~half the questions toward the report's weak skills. The practice page uses the browser **Web Speech API** (`SpeechRecognition` for transcript, `speechSynthesis` to read questions aloud). Answers POST to `/api/interview-feedback` for a scored critique.

The dashboard (`/dashboard`) reads `/api/progress`, which aggregates reports, learning-plan completion, and per-session average interview scores into a single "readiness score" = `Math.round((latestMatch + latestInterview) / 2)` when both exist.

## Commands

```bash
npm install
cp .env.example .env.local        # add ANTHROPIC_API_KEY
npm run dev                        # http://localhost:3000 — SQLite db auto-creates at data/app.db
npm run build                      # next build (standalone output for Docker)
npm run start                      # production server
npm run lint                       # next lint
docker compose up --build          # full app on :3000, ./data volume-mounted
```

There is no test runner configured. The Dockerfile pins `node:20-alpine` and requires `python3 make g++` to build `better-sqlite3`.

## Architecture

**Single-process stack.** Next.js handles both UI and API routes; SQLite is a local file at `data/app.db`; rate limiting and Anthropic client are in-process. There is no Redis, no separate worker, no auth service.

**Three layers worth knowing about:**

- `lib/db.js` — singleton `better-sqlite3` connection. Schema bootstrapped in `db.exec(...)` on first call to `getDb()`. WAL mode enabled. The `db` module-level variable is the cache — every API route calls `getDb()` (not `new Database(...)`). Tables: `users`, `gap_reports`, `learning_plan_items`, `interview_sessions`, `interview_answers`. Joins are done in app code, not SQL.

- `lib/anthropic.js` — `askClaudeForJSON(prompt, { maxTokens })` is the only Claude wrapper. It hardcodes `model: 'claude-sonnet-4-6'`, calls `messages.create`, strips ```` ```json ```` / ```` ``` ```` fences from the response, and `JSON.parse`s. **Every prompt that flows through this must explicitly instruct Claude to return raw JSON only** — the wrapper has no structured-output / tool-use fallback, so if Claude wraps in fences or adds prose, parsing throws.

- `lib/userId.js` — `getOrCreateUserId()` reads the `jrp_user_id` httpOnly cookie (1-year, lax). If absent, mints a UUID, sets the cookie, and inserts a `users` row. **Called from every API route that mutates or reads per-user data** — it is the identity boundary. There is no real auth; cross-device continuity is not possible.

- `lib/rateLimit.js` — in-memory `Map<key, timestamps[]>` sliding window. `getClientIp(request)` reads `x-forwarded-for`. Each AI-calling route uses a different bucket key and limit: `gap-analysis` 5/min, `interview-questions` 8/min, `interview-feedback` 20/min.

**API routes (all `runtime = 'nodejs'`):**

| Route | Methods | Calls Claude? | Per-user via cookie? |
|---|---|---|---|
| `/api/gap-analysis` | POST, GET | yes (POST) | yes |
| `/api/learning-plan` | POST, GET, PATCH | no — reuses gap report JSON | no (id-based) |
| `/api/interview-questions` | POST, GET | yes (POST) | yes |
| `/api/interview-feedback` | POST, GET | yes (POST) | no (session-id-based) |
| `/api/progress` | GET | no | yes |

**End-to-end user flow:** `/` → `/results?id=...` → `/learning-plan?reportId=...` → `/interview/setup?reportId=...` → `/interview/practice?sessionId=...` → `/interview/feedback?sessionId=...` → `/dashboard`. The same `reportId` / `sessionId` is threaded through `useSearchParams` at each step.

**Browser voice fallback.** `app/interview/practice/page.js` checks for `window.SpeechRecognition || window.webkitSpeechRecognition`; if absent (Firefox), it sets `voiceSupported=false` and renders a `<textarea>` for typed answers. The submit path is identical either way — keep that invariant when editing the page.

## Intentional limits (don't "fix" without being asked)

- No real auth — anonymous cookie only. README suggests NextAuth or Clerk for v2.
- SQLite is single-instance. The README explicitly says this won't work on Vercel serverless; swap `lib/db.js` to Postgres (Prisma + Supabase/Neon) before deploying there.
- In-memory rate limiter doesn't survive restarts and doesn't share across instances. README suggests Upstash Redis for multi-instance.
- `better-sqlite3` is a native module — the Docker builder stage keeps it in `node_modules` rather than relying on the standalone output to copy it (`Dockerfile` lines 23).
- No resume file upload — text paste only. v2 candidate per README.
- `lib/rateLimit.js` state is per-process; if you run two containers behind a load balancer, each has its own bucket and the effective limit doubles.

## Conventions observed in the code

- All API routes return JSON via `NextResponse.json(...)` and set explicit `runtime = 'nodejs'` at the top (because of `better-sqlite3`).
- All AI-calling routes wrap the Claude call in `try/catch` and return `{ error: '...' }` with 500 on failure. Client pages check `res.ok` and surface `data.error` to a `useState` `error` field.
- IDs everywhere are `randomUUID()` minted server-side in the route, not by the client.
- Tailwind utility classes are used directly inline; no separate `components/` directory exists. The `RootLayout` in `app/layout.js` sets the dark slate palette globally — page components assume `bg-slate-950` body.
- The learning-plan route **does not call Claude** — it derives items from the stored gap-report JSON, so creating a plan is instant and free. Don't add a Claude call there.
- Dashboard's `readinessScore` formula is in `/api/progress/route.js`; if you change it, also update the `app/dashboard/page.js` copy ("Combined score from your latest skill match and interview performance").
