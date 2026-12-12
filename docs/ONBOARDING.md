# Founder onboarding, screen by screen

From a founder's name to their first decision in about a minute. The stage demo is **Fabian Kerj, Co-Founder & CEO of Qualia** (Copenhagen, robot-data understanding; $9M led by Partech, launched 30 Nov 2026). Everything on his screens is public, business-level and sourced (`lib/demo-qualia.ts`); the workspace messages and € figures on the cards are fictional and labelled.

```mermaid
flowchart LR
  W["1 · Who are you?<br/>/onboard<br/>name only"] --> S["2a · Looking you up<br/>sources tick in"]
  S --> P["2b · Is this you?<br/>profile, a source per line"]
  P -->|Not me| C["Which company?"] --> S
  P -->|That's me| T["3 · Your team<br/>org chart builds itself<br/>fix titles, reports-to, tools"]
  T --> G["4 · Top 3<br/>/f/:id/go<br/>3 founder cards, then team tools"]
  G -->|Yes / Autopilot| D["Delegation flight<br/>down the org chart"]
  G -->|No| L["Learns: topic weight down"]
  D --> N["Next issue<br/>what changed + new top 3"]
  L --> N --> G
```

## The stage script (Fabian Kerj, Qualia)

| # | Screen | What the founder does | What they see | Time |
|---|---|---|---|---|
| 1 | Who are you? | Types "Fabian Kerj", Continue | One field, one button | 5 s |
| 2a | Looking you up | Nothing | Lines tick in every ~0.4 s, each with its source host: LinkedIn profile → qualia.dev → $9M round (Dealroom) → job posts (ways of working, tools) → "12 people with a current role" → four names and titles | 5 s |
| 2b | Is this you? | "That's me: build my team" | Qualia's site card and a real Qualia output from qualia.dev, then six facts, each linked: founder, company, co-founders, funding, launch, team size | 10 s |
| 3 | Your team | Optionally fixes a title or a reporting line, ticks tools, "Looks right: show my top 3" | Fabian, then Co-founders (Oscar, Ludvig, Max) and Engineering (Quantao's research team, Matan's platform team) appear one by one, ~140 ms apart | 15 s |
| 4 | Top 3 | Three connect-the-dots cards, each a dated message + a release from the last two weeks that changes a fact + impact + who tries it. No obvious news. | LeRobot v0.7.1 lerobot-score (humanoid pilot wants scores in LeRobot) → Quantao; Rerun 0.46 catalog writes (pilots want labels on a timeline) → Matan; Machine Minds podcast, curated hours beat volume (customer asks which of 4,000 teleop hours count) → Adrian. Each Yes flies down the chart | 30 s |

Why it is preloaded: on stage the research must be instant and identical every time, so typing "Fabian Kerj" (or company "Qualia") replays research verified on 12 Dec 2026. Any other name runs the live search (`lib/orgResearch.ts`), which works the same way: the founder's own profile pins the company page, so namesakes (there are at least three "Qualia"s) never mix in.

## Gold-standard onboarding, and how Relay meets each principle

| Principle | Where it comes from | Relay |
|---|---|---|
| **Time to value first.** The first session must end in the product's core value, not in setup. | Samuel Hulick, UserOnboard teardowns (useronboard.com, 2014 on); Wes Bush, *Product-Led Onboarding* (2021), "the Bowling Alley" | Name → top 3 in about a minute; tools are connected later, from the cards that need them |
| **Ask for as little as possible, infer the rest.** | Luke Wroblewski, "gradual engagement" (2008); Superhuman's concierge onboarding (Rahul Vohra, First Round Review, 2018) | One field. Company only if the name is ambiguous. Everything else is researched and shown for confirmation |
| **One question per screen, visible progress.** | Typeform-style conversational forms; Linear and Arc onboarding | Four steps, a four-segment progress bar, one primary button each |
| **Show your work; let users correct.** Trust comes from seeing where data came from. | Nielsen Norman Group, visibility of system status (Nielsen, 1994 heuristics) | Every fact and person links to its source; "Not me" goes back; reporting lines are labelled as guesses and editable |
| **Progressive disclosure.** | Nielsen Norman Group, "Progressive Disclosure" (2006) | The edit panel appears only after the chart is built; tools per person sit under each row |
| **Personalisation payoff must be visible.** The user must feel the product used what they gave it. | Duolingo and Headspace onboarding teardowns, Growth.Design case studies (growth.design) | The chart is *their* company; each card joins something their own team or customer said with a release from this week |
| **Permissions after value, never before.** | Hulick; Appcues onboarding guides | Nothing is connected or sent before the top 3; tool access is asked per person, later |
| **Motion explains, never decorates.** Ease-out on enter, under ~300 ms, no motion on frequent actions, respect reduced motion. | Emil Kowalski, "Great animations" and animations.dev (2024) | Search lines enter with ease-out and a drawn check; the chart builds parent-first; delegation flies along the reporting line; reduced motion shows the end state at once |

Weak point to watch: the build-up and search animation are a replay for the stage. For a real founder the live search takes 5 to 15 seconds, so the feed must show real progress (it does: lines are added as results return), and the "guessed from titles" note matters more because public titles are often vague.

## 1 · You (`/research`)

**Founder sees:** two fields, *Your full name* and *Company name*, plus a consent box ("This is me, or I have their permission"). One button: *Research me*.

**Behind it:** seven parallel web search lanes (person, company, funding news, GitHub, talks and podcasts, own writing, company site) and one deep research run that returns a structured profile with citations. Collision rule: a company hit that never mentions the founder is shown but not prefilled ("check this is yours"), because fictional TheAgentCompany collides with a real Austin company.

**Done when:** the lanes return (seconds); the deep run keeps filling fields for up to a minute.

## 2 · Profile (`/research`, same page)

**Founder sees:** *Your profile, as the web sees it*: stage, what you build, up to three topics, learning style, this month's focus, GitHub, company site, email. Every prefilled field carries its reason and a source link.

**Rule:** a field the founder edits is never overwritten by the deep run. Nothing is saved until the button.

**Button:** *Looks right: next, plug in your tools* → creates the founder, attaches GitHub and site as context sources, goes to step 3.

## 3 · Tools (`/f/:id/connect`)

**Founder sees:** one row per tool with its real logo: Slack, Gmail, Notion, GitHub, Google Calendar, Linear, Google Drive. *Connect* opens a sign-in sheet listing the exact read scopes. *Connect all* for the demo. After connecting, *What your tools found* lists the dated problems pulled out, e.g. "Sara Lind in #finance, 8 Dec: Northwind's procurement wants an EU AI Act clause".

**Behind it:** read-only. We keep the problem, who raised it and the date, not the message archive. Demo sign-in is simulated against a fake workspace that returns the real APIs' response shapes.

**Buttons:** *Next: your top 3 →* (primary) or *Pull my tasks* (task deck, secondary).

## 4 · Top 3 (`/f/:id/go`)

**Founder sees:** one card at a time, three in total, progress dots on top.

Each card has the same five parts:
1. Tag: `1 of 3 · Industry news · regulation`
2. Title, linked to the source
3. **Basis**: "Based on a Slack message from Sara Lind in #finance, dated 2026-12-08, about an enterprise contract asking for an EU AI Act clause. This will solve it: …" plus the quote
4. Three business-impact bullets (money, time, risk) and a link line
5. Who it goes to: "Sara (CFO): …"

**Buttons:** *No* and *Yes, send to Sara*. Keys: → / Y yes, ← / N no, Backspace back. *Undo* in the toast.

**Autopilot** (toggle, top right): every card goes to its owner after a short pause, without a Yes. The founder sees a running feed ("Sent EU AI Act to Sara (CFO): enterprise contract asking for an AI Act clause, Slack 2026-12-08") and can undo any send.

## 5 · Your team

**Founder sees:** the done screen: "2 yes, 1 no, 2 sent to your team", one line per teammate, and the org tree with the delegation animating from the founder node to the owner's node.

**Behind it:** delegation picks the owner deterministically: routing history first, then topic coverage, then keyword overlap. Two routes of a topic to the same person make them its owner, and the founder's own weight on that topic drops by 0.15. The teammate gets the item plus two podcast episodes on it (email is a dry run to the outbox unless sending is switched on). The teammate can answer *Not mine*, which weakens that route.

## 6 · Next issue

**Founder sees:** *What changed since last month*: every profile change with its reason ("You said no to …", "Routing: AI regulation → Sara"), then a fresh top 3.

**Behind it:** Yes raises the topic weight (+0.15), No lowers it and records the reason, Autopilot sends count as Yes unless undone. New items exclude everything already seen.

## Two entry paths

| Path | Starts at | Steps shown | Use |
|---|---|---|---|
| Demo | `/` → *Start* | 4 → 5 → 6 | Stage demo: scripted first month for TheAgentCompany, live search from month 2 |
| Real founder | `/research` | 1 → 6 | A founder onboarding themselves |

## The EU AI Act card: what is true (checked 12 Dec 2026)

The card exists because a buyer's procurement asked for an AI Act clause, and the founder needs to know exactly which obligations apply. All article numbers refer to Regulation (EU) 2024/1689 (the AI Act) unless noted.

| Question | Answer | Source |
|---|---|---|
| Is our product high-risk? | Yes, if it is used to recruit or select people (targeted job ads, filtering applications, evaluating candidates) or to decide on promotion, termination, task allocation, or to monitor and evaluate workers. | Annex III point 4(a) and (b); Art. 6(2) |
| Can we argue our way out? | Only if the system performs a narrow procedural or preparatory task and does not materially influence the decision. An Annex III system that profiles people is always high-risk. If we claim the exemption we must document it and still register. | Art. 6(3), 6(4) |
| Who does what? | We are the **provider** (we build and sell it). The customer is the **deployer** (they use it on their staff and applicants). If a customer white-labels or substantially modifies it, they become a provider. | Art. 3(3), 3(4), Art. 25 |
| Provider obligations | Risk management (Art. 9), data governance (Art. 10), technical documentation per Annex IV (Art. 11), automatic logging (Art. 12), instructions for deployers (Art. 13), human oversight so a recruiter can override (Art. 14), accuracy, robustness and cybersecurity (Art. 15), quality management system (Art. 17). | Arts 9 to 17 |
| Conformity assessment | Internal control (self-assessment) under Annex VI. No notified body for Annex III point 4. Then EU declaration of conformity, CE marking, and registration in the EU database before placing on the market. | Art. 43(2), Arts 47, 48, 49 |
| Deployer obligations (what the customer will ask us to support) | Use per instructions, assign trained human overseers, keep logs at least 6 months, inform workers' representatives and affected workers before putting it into use at work, inform people subject to decisions. | Art. 26(1), (2), (6), (7), (11) |
| When | Annex III high-risk obligations now apply from **2 December 2027** (moved from 2 August 2026). AI embedded in regulated products (Annex I): 2 August 2028. Transparency duties (Art. 50) applied from 2 August 2026, provider watermarking for systems already on the market from 2 December 2026. | Regulation (EU) 2026/1744 (Digital Omnibus on AI), signed 8 July 2026, OJ 24 July 2026, in force 27 July 2026 |
| Already in force | Ban on emotion recognition in the workplace and in education, since 2 February 2025. Never ship mood or emotion inference from video or voice in interviews. | Art. 5(1)(f), Art. 113(a) |
| Fines | High-risk and operator obligations: up to €15M or 3% of worldwide annual turnover. For SMEs and startups the lower of the two applies. Prohibited practices: €35M or 7%. | Art. 99(3), (4), (6) |

Sources:
- AI Act, Regulation (EU) 2024/1689: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
- Digital Omnibus on AI, Regulation (EU) 2026/1744: https://eur-lex.europa.eu/eli/reg/2026/1744/oj/eng
- Hogan Lovells on the agreed delay (dates for Annex III, Annex I, Art. 50(2)): https://www.hlc.com/en/publications/eu-legislators-agree-to-delay-for-highrisk-ai-rules
- Usercentrics on adoption timeline (Parliament 16 June, Council 29 June, OJ 24 July 2026): https://usercentrics.com/knowledge-hub/eu-ai-act-high-risk-delay-article-50-transparency-consent/

What the founder should take from it, in one line for the card: "Your screening feature is high-risk under Annex III point 4; you self-assess under Annex VI, and the obligations bite on 2 December 2027, so write the clause from Articles 9 to 17 and 26 now instead of a three-week open-ended legal draft."

Weak point to watch: the Commission's guidelines on the Art. 6(3) exemption and harmonised standards from CEN-CENELEC JTC 21 are still landing; until they do, "how much documentation is enough" is a judgement call, not a checklist.
