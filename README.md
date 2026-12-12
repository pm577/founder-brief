# Relay

Relay gives a founder the few things worth their time each month (industry news, new AI tools, open-source releases), each tied to a message from their own team, and sends each one to the teammate who will use it. Built in a six-hour hackathon in Copenhagen, 12 Dec 2026.

- Start: `/` → onboarding (type a name and company, confirm the team) → `/f/[id]/go` (Yes sends the card to the right person).
- Also: the org tree at `/f/[id]/org`, Slack and Discord views at `/f/[id]/slack` and `/f/[id]/discord`, and an MCP server at `/api/mcp`.
- Demo data is fictional: TheAgentCompany and Contoso Robotics (type "Alex Morgan" in onboarding), and their people are made up. Outbound integrations (Slack, Notion, email) are dry runs unless you set their env vars.
- `npm run check` runs a secret scan, typecheck, build and smoke test. MIT licensed.

The original build notes follow.

## Build notes (originally "Founder brief")

A founder newsletter that learns from feedback. Founders take a five-question survey and get issue 1, built from Exa search. They rate each item (Useful / More like this / Not for me, with a reason). Issue 2 then shows every change to their profile, every change to the Exa queries, and the reason for each.

## Run it

```bash
npm install
cp .env.example .env.local      # set EXA_API_KEY; for Claude: `ant auth login` or set ANTHROPIC_API_KEY
npm run dev                     # http://localhost:3000
```

Locally, state is kept in `data/db.json`. To deploy, run `supabase.sql` in a Supabase project, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`, then deploy to Vercel. Email is optional: set `RESEND_API_KEY`, `RESEND_FROM` and `APP_URL`.

## Checks

`npm run check` first runs `scripts/secret-scan.mjs`, which fails if any tracked file holds something that looks like a real key or a `.env` file other than `.env.example` is tracked. Keys live only in `.env.local`, which git ignores. It then runs the typecheck, a production build and `scripts/smoke.mjs`. The smoke test stubs Exa and Claude and walks the whole flow: survey, issue 1, email vote, team, delegation, integrations dry run, pulse check, and the issue 2 change list. CI runs the same on every PR, and a PR merges only when it passes.

## How the loop works

- `lib/profile.ts` holds everything that decides what changes. The profile holds topic weights, per-topic query modifiers, a "more like this" anchor, a recency window, and preferred and excluded domains. `plan()` turns it into one Exa query per topic. The top 4 topics share 6 slots, allocated by largest remainder. `applyVotes()` holds the fixed rules. Each rule writes a `ProfileEvent` (field, before, after, why), and those events are the "what changed and why" list.
- `lib/exa.ts` runs `exa.search` once per topic, in parallel. Recency goes in as `startPublishedDate` and distrusted sources as `excludeDomains`, so Exa enforces both. Preferred domains are ranked first. Links already sent are never repeated.
- `lib/claude.ts` (Claude Opus 5.5, effort low, structured outputs, server-side refusal fallbacks) does two small jobs: a one-line takeaway per item, and mapping the free-text answer into the same boost / add / drop format, clamped to ±0.4. Claude never edits the profile directly.
- `lib/store.ts` uses Supabase when it is configured and the JSON file otherwise. `profile_events` gets an append-only copy of every change, ready for analysis.
- `lib/email.ts` sends each issue with one-click rating links (`/api/f`). A click records the vote and opens the issue page.

## Integrations

Everything lives in `lib/integrations/` and `app/api/integrations/`. Each integration is a dry run until its env vars are set: the exact payload is written to `data/outbox/` and returned, and nothing is sent. `GET /api/integrations` shows which are live.

| Integration | Kind | Env vars | What it does |
|---|---|---|---|
| Slack | channel | `SLACK_WEBHOOK_URL` | Posts the issue with one-click rating links (same `/api/f` links as email) and the "what changed and why" list |
| Notion archive | channel | `NOTION_TOKEN`, `NOTION_PARENT_PAGE_ID` | Creates one child page per issue, items plus changes, via the markdown body (Notion-Version 2026-03-11) |
| Email | channel | `RESEND_API_KEY`, `RESEND_FROM` | Wraps the existing Resend sender |
| Google Calendar | source | `GCAL_ICS_URL` | Reads the next 14 days from the calendar's secret iCal address and proposes topic boosts |
| GitHub | source | `EXA_API_KEY`; `GITHUB_USER` or `input.github` skips the search; `GITHUB_TOKEN` optional | Exa finds the founder's GitHub account from name, company and site; their repos pushed in the last 30 days drive topic boosts |
| Websites | source | `EXA_API_KEY`, `FOUNDER_SITE_URL` or `input.site` | Exa reads the company site plus up to 4 subpages (pricing, careers, about, product); `input.reads` adds the sites the founder reads to preferred sources |

- `POST /api/integrations/deliver/[id]` with `{"channels":["slack","notion"],"dry":true}` delivers the latest issue.
- `POST /api/integrations/context/[id]` with `{"sources":["calendar"]}` previews changes; add `"apply":true` to write them. Applied events go to `pendingContext` and head the next issue's change list. `"sample":true` uses demo data instead of the real source. `"input"` carries opt-in values: `{"github":"login","site":"acme.com","company":"Acme","reads":["lennysnewsletter.com"]}`.

Context rules are deterministic, like the feedback rules, and shared by every source (`lib/integrations/rules.ts`): each text (an event title, a repo's name, description and topics, a page of the company site) is matched against fixed keyword lists per topic. Each matching text adds 0.1 to an existing topic, capped at +0.2; a topic the founder doesn't have is added at 0.55 once two events match. Reasons name the keyword and count, never the meeting title or page text, and that text is not stored. Applied at most once per issue. Limits: recurring events count once, and times with a TZID are read as UTC (fine for a 14-day window).

Demo company: `"demo": true` on the context route plugs in TheAgentCompany, a fictional software company with a public GitHub org (github.com/TheAgentCompany) and site (theagentcompany.github.io), built for the CMU agent benchmark of the same name. Its repos haven't been pushed in 30 days, so the GitHub source falls back to the 8 most recently updated repos and says so in its notes.

GitHub discovery: Exa searches github.com for the founder (name from the survey, plus `company` and `site`). Each candidate account is checked against GitHub's own profile; a match on the profile's website, name or company marks it verified. Exactly one verified candidate is used straight away, and the change list says which account and why. Otherwise the response has `mode: "confirm"` and a `candidates` list for the founder to pick from, and nothing changes until they send `input.github`. Website pages are fetched by Exa, never by this server, so a pasted URL can't make the app call internal addresses.

Adding an integration is one file that implements `Channel` or `Source` from `lib/integrations/types.ts`, registered in `lib/integrations/index.ts`.

## Swipe and delegation
- `/f/[id]/swipe`: swipe right for Useful, left for Not for me, up for More like this, down to Delegate. The app picks the teammate from routing history, topic coverage and Exa footprint, then emails them the item plus 2 Exa podcast episodes. When the same person gets 2 routes on a topic, they become its owner and the founder's weight on it drops by 0.15.
- Task deck (same page, "Your tasks this week"): tasks come from the Google Calendar iCal feed (next 7 days, skipping 1:1s and lunches), a Notion tasks database (`NOTION_TASKS_DB_ID`, open items only) or typed in; a sample week otherwise. Exa finds 2 resources per task, preferring how a named company handled the same thing. Right/up/left go through the same feedback rules as the issue; down hands the task plus resource to a teammate. Delegated tasks leave the founder's deck. Unlike calendar context, task titles are stored, because each card names its task.
- `GET /api/founders/[id]/suggestions` lists every delegated suggestion (task, resource, teammate, reason, podcasts, delivery, the teammate's answer) in a stable shape, `DelegatedSuggestion` in `lib/team.ts`, for anything built on top of the delegation layer.

## Suggestion to MVP (layer 3)
- `/f/[id]/mvp` lists every delegation. "Make an MVP" asks Claude (`lib/mvp.ts`) for a one-screen spec (problem, what the source does, 3-5 steps, end of week one, success metric, risks) and a self-contained one-page HTML prototype of the thing itself, sized for that teammate's role. A teammate's "Yes" on a delegation email builds one automatically after the response (`after()` in `/api/d`; set `MVP_ON_YES=0` to turn that off).
- The teammate gets an email with the spec, a link to the prototype and "Yes, I'll try it" / "Not now" links (`/api/mvp/answer`). Same rule as delegation: dry run to `data/outbox/` unless `DELEGATE_SEND=1` with Resend. Each MVP adds an `MVP:` line to the next issue's change list.
- Prototypes are model-written HTML, so `/api/mvp` serves them under `Content-Security-Policy: sandbox allow-scripts` with no network: opaque origin, no app cookies or API. If Claude is not configured or declines, a fixed checklist template is used and the UI says so.

## Start from a name

`/research` lets a founder type their full name and company name. Exa then researches both, and the founder confirms the result before anything is saved.

- **Quick pass** (`POST /api/research` with `{name, company, consent: true, deep: true}`): seven Exa lanes run in parallel. They cover the person (people search), the company (company search), the company's team and hiring, the GitHub account (the founder's own and the company org, each checked against GitHub's profile), funding and news, talks and podcasts, and the founder's own writing.
- **Deep pass**: an Exa Agent run (`effort: "medium"`) with a JSON output schema and citations for each field. The page polls `GET /api/research/[run]` and fills in only the fields the founder hasn't edited.
- **Proposal**: deterministic, and every field carries a reason and a source link. The rules guard against name collisions. A people result only counts if it carries the full name and the company. A company result that doesn't mention the founder is flagged "check this is yours" and is not prefilled.
- Confirming creates the founder through `/api/founders`. It then applies the confirmed GitHub account and site as context, so issue 2 already reflects them.
- Consent is required (`consent: true`). Results are not stored.

Tested on TheAgentCompany, a fictional company with the fictional CTO "Sarah Johnson". The people search returned real people called Sarah Johnson and the co-founders of a real Austin startup called "The Agent Company". The collision rules dropped all of them. Role came from the benchmark paper's employee roster, GitHub from the verified TheAgentCompany org, and the Austin company was flagged rather than used.

## The librarian

`/f/[id]/library` (lib/librarian.ts, `/api/founders/[id]/library`): per task this week, a GitHub repo of someone who already built it, Anthropic and OpenAI material on the same problem, and a Claude-written "how it's relevant + suggestion". Each suggestion works like a pull request: "I'll use it" merges, "Won't use" closes, both move the topic weight by 0.05 and land in the next issue's change list; Rewind restores the exact weight. Estimates ("likely you use it", "likely the teammate says yes") are Beta(1,1) posteriors over the founder's own answers. "Send to" goes through the delegation layer. With no tasks synced it uses a sample week for the demo team (CEO evaluator, CFO, go-to-market lead, CTO). Pitch and roadmap: PITCH.md.

## Plug in your tools (fake workspace)

`/f/[id]/connect` shows Notion, Slack, Gmail, Google Calendar, GitHub, Linear and Google Drive, each with its real logo (CC0 Iconify "logos" set, in `lib/workspace/logos.ts`). Connect opens a simulated OAuth consent card listing scopes; Allow connects at once. "Pull my tasks" turns everything connected into this week's tasks.

- `lib/workspace/fixtures.ts`: TheAgentCompany's week: Notion tasks, Slack asks from Sara, Jonas and Ali (the sample team, so tasks can be delegated to them), unread Gmail threads from an investor, a candidate and a customer, calendar meetings, GitHub and Linear issues, Drive review requests. Dates are relative to today.
- `GET /api/fake/[provider]`: the fake API. Each response uses that product's real response shape (Notion data source query, Slack `conversations.history`, Gmail threads, iCal, GitHub issues, Linear GraphQL, Drive files).
- `lib/workspace/index.ts`: one parser per provider from that shape to tasks, with a reason per task ("Asked you in #sales-marketing", "Unread, needs a reply"). A live adapter only has to fetch the real response; the parser stays.
- `GET/POST /api/workspace/[id]` with `{provider: "slack" | "all", on}`: connection state, kept on the founder record. Tasks from connected tools go first in `syncTasks`, interleaved so a short deck covers every tool.

## Known limits
- Exa's `findSimilar` is deprecated in exa-js 2.30, so "More like this" anchors the topic query on the liked title. Expect overlap with earlier results. `numResults` is set to 2n+4 so that dedupe still leaves enough new links.
- Email link scanners can pre-fetch one-click GET links and record votes nobody cast. Before real users, change `/api/f` to show a confirm button that POSTs.
- Weights move in fixed steps of 0.15 to 0.35 per click. That is deliberate for the demo, but too reactive for real use. A Beta posterior per topic, or decay, fits better once there are several issues of data.
- No exploration slot: a topic that drops out of the top 4 is never tested again. Reserve one slot for exploration.
- No authentication: anyone with the founder URL (a UUID) can read and rate the brief.

## Launch cards in Slack and over MCP

The brief lives where the team already works. `lib/cards.ts` defines one card shape that every surface renders: an AI launch from the latest issue, the teammate it would go to (same router as delegation), the CEO's Yes / No, and a **worth-switching report**. Yes sends the launch to that teammate through the delegation layer (dry run unless `DELEGATE_SEND=1`); No is recorded and shown in the next change list, and nothing is sent.

Worth switching scores the five questions from the team discussion, 1 to 5 each, against the company's current tools (`f.stack`, a demo stack otherwise): time to switch, ease for employees, whether context comes along, whether the result is significantly better, and whether it will stay better. The verdict is switch (average 3.6+ and "better" 4+), pilot (2.8+) or wait. Every card gets a rules report at once, and each note names its reason (for example "launch claims only, no numbers in the coverage"). `worth_switching` or the "Why switch?" button asks Claude for a fuller one, cached per URL, with the rules as fallback.

| Surface | Endpoint | Set up |
|---|---|---|
| Cards for any UI | `GET /api/founders/[id]/cards` | none |
| MCP server | `POST /api/mcp` (Streamable HTTP, stateless JSON) | `MCP_TOKEN` (Bearer; required anywhere public), `MCP_FOUNDER_ID` optional default |
| Slack bot: post the cards | `POST /api/slack/post` `{"founder_id":"…","dry":false}` | `SLACK_BOT_TOKEN`, `SLACK_CHANNEL`; dry run to `data/outbox/` otherwise |
| Slack bot: buttons | `POST /api/slack/interact` | `SLACK_SIGNING_SECRET`; unsigned requests get 401 |
| Slack bot: `/brief` | `POST /api/slack/command` | same; `SLACK_FOUNDER_ID` picks the default brief |

MCP tools: `get_brief`, `answer_card` (yes / no, optional `to`), `delegate`, `worth_switching`, `get_team`. Connect Claude Code with
`claude mcp add --transport http founder-brief https://YOUR-APP/api/mcp --header "Authorization: Bearer $MCP_TOKEN"`, or add the same URL as a custom connector in Claude. Then ask "what launched this week, and is any of it worth switching to?".

Slack: create the app from `slack-manifest.yml` (replace `YOUR-APP`), install it, invite the bot to the channel and set the env vars. Buttons answer within Slack's 3-second limit and finish in `after()`, then replace the message through Slack's `response_url` (only `hooks.slack.com` URLs are called). Teams and Google Chat are a new renderer over the same `Card`, plus their own signature check.
