# Founder brief

A founder newsletter that learns from feedback. Founders take a five-question survey and get issue 1, built from Exa search. They rate each item (Useful / More like this / Not for me, with a reason). Issue 2 then shows every change to their profile, every change to the Exa queries, and the reason for each.

## Run it

```bash
npm install
cp .env.example .env.local      # set EXA_API_KEY; for Claude: `ant auth login` or set ANTHROPIC_API_KEY
npm run dev                     # http://localhost:3000
```

Locally, state is kept in `data/db.json`. To deploy, run `supabase.sql` in a Supabase project, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then deploy to Vercel. Email is optional: set `RESEND_API_KEY`, `RESEND_FROM` and `APP_URL`.

## How the loop works

- `lib/profile.ts` holds everything that decides what changes. The profile holds topic weights, per-topic query modifiers, a "more like this" anchor, a recency window, and preferred and excluded domains. `plan()` turns it into one Exa query per topic. The top 4 topics share 6 slots, allocated by largest remainder. `applyVotes()` holds the fixed rules. Each rule writes a `ProfileEvent` (field, before, after, why), and those events are the "what changed and why" list.
- `lib/exa.ts` runs `exa.search` once per topic, in parallel. Recency goes in as `startPublishedDate` and distrusted sources as `excludeDomains`, so Exa enforces both. Preferred domains are ranked first. Links already sent are never repeated.
- `lib/claude.ts` (Claude Opus 5.5, effort low, structured outputs, server-side refusal fallbacks) does two small jobs: a one-line takeaway per item, and mapping the free-text answer into the same boost / add / drop format, clamped to ±0.4. Claude never edits the profile directly.
- `lib/store.ts` uses Supabase when it is configured and the JSON file otherwise. `profile_events` gets an append-only copy of every change, ready for analysis.
- `lib/email.ts` sends each issue with one-click rating links (`/api/f`). A click records the vote and opens the issue page.

## Known limits
- Exa's `findSimilar` is deprecated in exa-js 2.30, so "More like this" anchors the topic query on the liked title. Expect overlap with earlier results. `numResults` is set to 2n+4 so that dedupe still leaves enough new links.
- Email link scanners can pre-fetch one-click GET links and record votes nobody cast. Before real users, change `/api/f` to show a confirm button that POSTs.
- Weights move in fixed steps of 0.15 to 0.35 per click. That is deliberate for the demo, but too reactive for real use. A Beta posterior per topic, or decay, fits better once there are several issues of data.
- No exploration slot: a topic that drops out of the top 4 is never tested again. Reserve one slot for exploration.
- No authentication: anyone with the founder URL (a UUID) can read and rate the brief.
