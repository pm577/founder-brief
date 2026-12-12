# Founder onboarding, screen by screen

From a founder's name to the first delegated tool in under five minutes, then a loop that gets sharper with every answer. The demo company is TheAgentCompany (fictional B2B SaaS HR-tech, team: Ali CTO, Mia website lead, Noah product designer, Sara CFO, Jonas go-to-market). The worked example through every step is the EU AI Act card.

```mermaid
flowchart LR
  A["1 · You<br/>/research<br/>name + company"] --> B["2 · Profile<br/>/research<br/>confirm what the web says"]
  B --> C["3 · Tools<br/>/f/:id/connect<br/>Slack, Gmail, Notion,<br/>GitHub, Calendar"]
  C --> D["4 · Top 3<br/>/f/:id/go<br/>evidence + 3 reasons"]
  D -->|Yes| E["5 · Your team<br/>delegated to the owner<br/>org tree lights up"]
  D -->|No| F["recorded with reason<br/>topic weight down"]
  D -->|Autopilot| E
  E --> G["6 · Next issue<br/>what changed + new top 3"]
  F --> G
  G --> D
  S["Landing /<br/>Start (demo)"] -.skips 1-3.-> D
```

The header on every page shows the same six steps: **You · Profile · Tools · Top 3 · Your team · Next issue**.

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
