# Dry Run — Job Readiness Platform

Find what's missing. Practice until it isn't.

A full-stack Next.js app combining two tools into one loop:

1. **Skill gap analysis** — paste a resume + job description, get a match score and a prioritized list of what's missing.
2. **Voice-based interview practice** — mock interviews that lean harder on whatever the skill gap report flagged as weak, with live transcription, AI feedback, and a readiness score that tracks over time.

---

## What's actually built here

This is a working application, not a mockup:

- Real Claude API calls for the skill-gap analysis, interview question generation, and answer feedback
- A real SQLite database (file-based) persisting reports, learning plan items, interview sessions, and answers
- Browser-native voice (Web Speech API) for speaking questions aloud and transcribing spoken answers — no third-party voice API costs
- A working end-to-end flow: landing page → gap report → learning plan → interview setup → voice practice → feedback → progress dashboard
- Basic in-memory rate limiting on the three AI-calling endpoints
- Anonymous, cookie-based identity so a person's progress persists across visits without needing a full login system yet

## What's intentionally left as a next step

Be aware of these before you call this "done" for a real launch:

- **No real user accounts.** People are identified by an anonymous cookie, not email/password or OAuth. Good enough for an MVP; add [NextAuth.js](https://authjs.dev) or [Clerk](https://clerk.com) when you want people to log in across devices.
- **No payments.** There's no Stripe integration yet — this is the product, not the business model wiring.
- **SQLite is single-instance.** It's great for a single Docker container or VPS, but it won't work on serverless platforms like Vercel (no persistent disk) and won't scale across multiple app instances. If you need that, swap `lib/db.js` for Postgres (e.g. via [Prisma](https://www.prisma.io) + [Supabase](https://supabase.com) or [Neon](https://neon.tech)) — the rest of the app doesn't need to change.
- **Rate limiting is in-memory.** Fine for one instance; move to Redis (e.g. [Upstash](https://upstash.com)) if you run more than one.
- **Voice support varies by browser.** Chrome and Edge support the Web Speech API well. Safari is partial. Firefox doesn't support `SpeechRecognition` at all — the app detects this and falls back to a typed-answer textarea automatically, so nothing breaks, but it's worth knowing.
- **No resume file upload (PDF/DOCX) yet.** People paste resume text directly. Adding file upload + parsing (e.g. with `pdf-parse` or `mammoth`) is a reasonable v2 addition.

## Project structure

```
app/
  page.js                          Landing page (resume + JD input form)
  results/page.js                 Gap analysis results
  learning-plan/page.js            Checklist of skill gaps + resources
  interview/setup/page.js          Choose role, type, difficulty
  interview/practice/page.js       Voice-based mock interview
  interview/feedback/page.js       Session summary
  dashboard/page.js                Progress over time
  api/
    gap-analysis/route.js          POST: run analysis, GET: fetch a report
    learning-plan/route.js         POST: generate plan, GET/PATCH: read/update items
    interview-questions/route.js   POST: generate questions, GET: fetch a session
    interview-feedback/route.js    POST: score an answer, GET: fetch all answers
    progress/route.js              GET: aggregated dashboard data
lib/
  db.js           SQLite connection + schema
  anthropic.js     Claude API wrapper (JSON-mode prompting)
  userId.js        Anonymous cookie-based identity
  rateLimit.js     In-memory rate limiter
```

## Local setup

```bash
npm install
cp .env.example .env.local
# edit .env.local and add your real ANTHROPIC_API_KEY (get one at https://console.anthropic.com/)
npm run dev
```

Visit `http://localhost:3000`. The SQLite database file is created automatically at `data/app.db` on first run.

## Deploying

### Option A — Docker (recommended, works anywhere with persistent disk)

```bash
echo "ANTHROPIC_API_KEY=sk-ant-your-key" > .env
docker compose up --build
```

This works on any VPS (DigitalOcean, Hetzner, a Railway/Render Docker service, your own server). The `./data` folder is mounted as a volume so your database survives container restarts.

### Option B — Render / Railway (Docker-based)

Both platforms can build directly from this `Dockerfile`. Add a persistent volume mounted at `/app/data` so the SQLite file isn't wiped on redeploy, and set `ANTHROPIC_API_KEY` in their environment variable settings.

### Option C — Vercel

Works, with one change: **Vercel's serverless functions don't have persistent disk**, so SQLite will reset on every deploy and won't work reliably across requests. Before deploying here, swap `lib/db.js` to use a hosted Postgres database (Neon and Supabase both have generous free tiers and work well with Vercel). The API route logic doesn't need to change — only the data layer.

## Cost notes

Each gap analysis, question-generation, and feedback call is one Claude API call. At typical usage (a few reports + one interview session per active user), cost per user session is low, but if this gets real traffic, keep an eye on usage in the [Anthropic Console](https://console.anthropic.com/) and consider tightening the rate limits in `lib/rateLimit.js` further.

## Suggested next build priorities

1. Real auth (so people can log in from multiple devices)
2. Resume file upload (PDF/DOCX parsing)
3. Postgres swap if you expect meaningful traffic or plan to deploy serverless
4. Payment/subscription gating (e.g. free gap report, paid unlimited interview practice)
5. A proper landing page above the form — social proof, sample report preview, FAQ — once you have real users to draw from
